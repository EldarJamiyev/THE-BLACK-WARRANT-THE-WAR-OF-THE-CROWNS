extends RefCounted
## SilverThaw — Archived pre-opening Darian–Eveline–Eldar story module.

const SILVER_THAW_FIRST_DAY: int = 18
const SILVER_THAW_STAGE_COUNT: int = 3
const SILVER_THAW_INTERVAL_DAYS: int = 7
const SILVER_THAW_STAGE_LOCATIONS: Array = ["blackthorne_keep", "frostgate_outer_hall", "blackthorne_keep"]
const SILVER_THAW_STAGE_CHOICE_IDS: Array = [
	["eveline_reviews_own_letters", "odran_corroborates_receipts", "hold_for_silvercross_reply"],
	["eveline_issues_bounded_reply", "request_protocol_basis", "request_intelligence_provenance"],
	["serella_explains_register", "darian_writes_personal_reply", "eldar_declines_direct_contact"]
]
const SILVER_THAW_STATUS_VALUES: Array = [
	"not_started", "private_review_requested", "independent_corroboration_requested", "reply_held",
	"bounded_envoy_reply", "protocol_basis_requested", "intelligence_provenance_requested",
	"register_explained", "personal_reply_drafted_not_sent", "parental_reply_only",
	"completed", "legacy_migrated_not_retroactive"
]

static func _default_silver_thaw_state() -> Dictionary:
	return {
		"stage": 0, "next_offer_day": SILVER_THAW_FIRST_DAY, "pending_stage": -1,
		"last_offer_day": 0, "last_resolved_day": 0,
		"opening_choice": "", "corridor_choice": "", "final_choice": "",
		"status": "not_started", "choice_history": [], "obligation_ledger": []
	}

static func _sanitize_silver_thaw_state(cs: Node, raw: Variant) -> Dictionary:
	var state: Dictionary = _default_silver_thaw_state()
	if typeof(raw) != TYPE_DICTIONARY:
		# Existing saves already beyond this opening are not interrupted retroactively.
		if cs.campaign_day >= SILVER_THAW_FIRST_DAY:
			state["stage"] = SILVER_THAW_STAGE_COUNT
			state["next_offer_day"] = cs.campaign_day + 1
			state["status"] = "legacy_migrated_not_retroactive"
		return state

	var source: Dictionary = raw as Dictionary
	var stage: int = clampi(int(source.get("stage", 0)), 0, SILVER_THAW_STAGE_COUNT)
	state["stage"] = stage
	state["next_offer_day"] = maxi(SILVER_THAW_FIRST_DAY, int(source.get("next_offer_day", SILVER_THAW_FIRST_DAY))) if stage < SILVER_THAW_STAGE_COUNT else 0
	state["last_offer_day"] = clampi(int(source.get("last_offer_day", 0)), 0, cs.campaign_day)
	state["last_resolved_day"] = clampi(int(source.get("last_resolved_day", 0)), 0, cs.campaign_day)
	var pending: int = int(source.get("pending_stage", -1))
	state["pending_stage"] = pending if pending == stage and stage < SILVER_THAW_STAGE_COUNT else -1

	for pair: Array in [
		["opening_choice", 0],
		["corridor_choice", 1],
		["final_choice", 2]
	]:
		var field: String = str(pair[0])
		var choice_stage: int = int(pair[1])
		var choice_id: String = str(source.get(field, ""))
		state[field] = choice_id if (SILVER_THAW_STAGE_CHOICE_IDS[choice_stage] as Array).has(choice_id) else ""
	var status: String = str(source.get("status", "not_started"))
	state["status"] = status if SILVER_THAW_STATUS_VALUES.has(status) else "not_started"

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
			if not (SILVER_THAW_STAGE_CHOICE_IDS[event_stage] as Array).has(choice_id) or seen_stages.has(event_stage):
				continue
			seen_stages[event_stage] = true
			history.append({"stage": event_stage, "day": event_day, "choice_id": choice_id})
	history.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("stage", 0)) < int(b.get("stage", 0)))
	state["choice_history"] = history.slice(maxi(0, history.size() - SILVER_THAW_STAGE_COUNT), history.size())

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
	state["obligation_ledger"] = obligations.slice(maxi(0, obligations.size() - SILVER_THAW_STAGE_COUNT), obligations.size())
	return state

static func offer_silver_thaw_dispatch(cs: Node, force_reoffer: bool = false) -> void:
	var stage: int = int(cs.silver_thaw_state.get("stage", 0))
	if stage >= SILVER_THAW_STAGE_COUNT or cs.campaign_day < SILVER_THAW_FIRST_DAY:
		return
	if cs.campaign_day < int(cs.silver_thaw_state.get("next_offer_day", SILVER_THAW_FIRST_DAY)):
		return
	if cs.player_location_id != str(SILVER_THAW_STAGE_LOCATIONS[stage]):
		return
	# All existing multi-stage dispatches retain exclusive use of the shared modal.
	var other_pending: Array = [
		int(cs.halvar_reckoning.get("pending_stage", -1)),
		int(cs.eighth_measure.get("pending_stage", -1)),
		int(cs.valedorn_rivalry.get("pending_stage", -1)),
		int(cs.four_ledgers_state.get("pending_stage", -1)),
		int(cs.black_stair_rivalry.get("pending_stage", -1)),
		int(cs.sanctuary_cold_war.get("pending_stage", -1)),
		int(cs.weir_ford_state.get("pending_stage", -1)),
		int(cs.three_seal_crisis.get("pending_stage", -1)),
		int(cs.silver_thaw_state.get("pending_stage", -1))
	]
	for pending_v: Variant in other_pending:
		if int(pending_v) >= 0:
			return
	var pending: int = int(cs.silver_thaw_state.get("pending_stage", -1))
	if pending >= 0 and pending != stage:
		return
	if not force_reoffer and pending == stage:
		return
	if not force_reoffer and int(cs.silver_thaw_state.get("last_offer_day", 0)) == cs.campaign_day:
		return
	var dispatch: Dictionary = _build_silver_thaw_dispatch(cs, stage)
	if dispatch.is_empty():
		return
	cs.silver_thaw_state["pending_stage"] = stage
	cs.silver_thaw_state["last_offer_day"] = cs.campaign_day
	cs.speed = 0
	cs.dispatch_offered.emit(dispatch)
	cs.state_changed.emit()

static func _build_silver_thaw_dispatch(cs: Node, stage: int) -> Dictionary:
	var choices: Array = []
	var title: String = ""
	var subtitle: String = ""
	var body: String = ""
	if stage == 0:
		title = "THE SILVER THAW · THE MISSING ENCLOSURE"
		subtitle = "Campaign Day %d · Blackthorne Keep · Private correspondence" % cs.campaign_day
		body = "A Veyrmark packet addressed to Lady Eveline Rosenthal, House Garamov's Principal Envoy, has arrived through the ordinary courier channel. Its dispatch register lists an enclosure that is not in the received packet. The outer seal resembles the sender's earlier marks, but no receiving witness can certify what was inside when the packet left Silvercross. The letter asks whether Eveline's former relationship with Eldar and her co-parenting of Darian give her a household voice beyond her written envoy delegation. They do not: she is an independent adult co-parent and serves under a bounded House commission, not as Eldar's wife, Regent or an Elector. No one has established whether the missing enclosure was omitted at origin, separated in transit or never attached. The household's old winter account records that Eveline's escort was stranded near Wolfcross / Bellwether by closed passes when Eldar was nineteen and Eveline eighteen; it gives no exact day, private medical detail or single 'first meeting'. Their paths had already crossed through Silvercross trade and safe-passage correspondence. The current packet is a new matter, not proof of an old conspiracy. Choose what to verify before replying."
		choices = [
			{
				"label": "Let Eveline Compare the Letter with Her Own Correspondence",
				"silver_thaw_stage": 0, "silver_thaw_choice": "eveline_reviews_own_letters",
				"silver_thaw_counterparty": "Lady Eveline Rosenthal",
				"silver_thaw_obligation": "Eveline will compare the received copy with letters already in her lawful possession; no source, sender or missing enclosure is presumed.",
				"note": "The Silver Thaw: Eveline began a private comparison against correspondence already in her possession. The missing enclosure remains unaccounted for."
			},
			{
				"label": "Ask Odran Voss for an Independent Dispatch-Receipt Check",
				"silver_thaw_stage": 0, "silver_thaw_choice": "odran_corroborates_receipts",
				"silver_thaw_counterparty": "Master Odran Voss and the existing courier record holders",
				"silver_thaw_obligation": "Request a narrow comparison of dispatch, gate and receiving records; do not expose a protected source or infer authorship from a gap.",
				"note": "The Silver Thaw: an independent receipt comparison was requested through Odran Voss. A missing handover record will remain a gap, not proof of removal."
			},
			{
				"label": "Hold the Reply Until Silvercross Supplies a Certified Copy",
				"silver_thaw_stage": 0, "silver_thaw_choice": "hold_for_silvercross_reply",
				"silver_thaw_counterparty": "The Veyrmark Silvercross Chancery",
				"silver_thaw_obligation": "Request a certified copy and its dispatch receipt before replying; make no accusation and grant no additional authority.",
				"note": "The Silver Thaw: the household held its response pending a certified Silvercross copy and dispatch receipt. The packet's history remains open."
			}
		]
	elif stage == 1:
		var opening: String = str(cs.silver_thaw_state.get("opening_choice", ""))
		var opening_line: String = "The original has not been independently compared."
		if opening == "eveline_reviews_own_letters":
			opening_line = "Eveline's private comparison found matching wording in her own retained correspondence, but it did not supply the absent enclosure or prove what happened in transit."
		elif opening == "odran_corroborates_receipts":
			opening_line = "Odran's preliminary review confirms the dispatch entry and a receiving mark, but the handover interval contains no witnessed list of enclosures."
		elif opening == "hold_for_silvercross_reply":
			opening_line = "Silvercross has sent a certified text of the letter, but the enclosure is still not identified in the copy or in the receiving record."
		title = "THE SILVER THAW · THE CORRIDOR OF COPIES"
		subtitle = "Campaign Day %d · Frostgate Outer Hall · External diplomatic threshold" % cs.campaign_day
		body = "%s A separate Valedorn protocol note from Lord Chamberlain Othric Pell asks that any reply identify Eveline's formal capacity rather than rely on household custom. A short intelligence assessment attributed to Lady Mirena Vaust labels the alleged electoral connection as unverified and withholds its source; that is a caveat, not evidence of wrongdoing. Both offices remain in Valedorn and have communicated by courier; neither officer is physically present at Frostgate. Veyrmark's Grand Duke holds one of the Seven Elector offices, but Eveline does not hold that vote and cannot pledge it. The Outer Hall is an external diplomatic threshold, not permission to cross the Closed Frontier. Its clerk can record receipt and custody, not decide Veyrmark's internal law. Choose the narrowest reply that preserves the evidence and Eveline's actual mandate." % opening_line
		choices = [
			{
				"label": "Let Eveline Issue a Bounded Reply Under Her Existing Envoy Commission",
				"silver_thaw_stage": 1, "silver_thaw_choice": "eveline_issues_bounded_reply",
				"silver_thaw_counterparty": "Lady Eveline Rosenthal and House Garamov's existing delegation",
				"silver_thaw_obligation": "Reply only within the existing written commission; state that co-parenting and former affection confer no extra treaty, Regency or Elector authority.",
				"note": "The Silver Thaw: Eveline issued a bounded reply under her existing envoy commission. No Elector vote, treaty power or household office changed."
			},
			{
				"label": "Require Othric to Cite the Protocol Rule and Intended Recipient",
				"silver_thaw_stage": 1, "silver_thaw_choice": "request_protocol_basis",
				"silver_thaw_counterparty": "Lord Chamberlain Othric Pell's Valedorn protocol office",
				"silver_thaw_obligation": "Ask for the rule, authorized recipient and scope of the request; do not treat precedence as a succession judgment.",
				"note": "The Silver Thaw: Othric's office was asked to identify its protocol basis and intended recipient. No exclusion, legal finding or foreign authority was inferred."
			},
			{
				"label": "Request Mirena's Confidence Grade Without Demanding Her Source",
				"silver_thaw_stage": 1, "silver_thaw_choice": "request_intelligence_provenance",
				"silver_thaw_counterparty": "Lady Mirena Vaust's Valedorn intelligence office",
				"silver_thaw_obligation": "Request the distinction between observation, inference and unverified report; do not compel disclosure of a protected source.",
				"note": "The Silver Thaw: Mirena's office was asked to separate observation from inference and label confidence. Her protected source was not compelled."
			}
		]
	else:
		var corridor: String = str(cs.silver_thaw_state.get("corridor_choice", ""))
		var corridor_line: String = "The correspondence remains in the custody of its existing offices."
		if corridor == "eveline_issues_bounded_reply":
			corridor_line = "Eveline's reply was issued within her existing commission; it did not bind another polity or claim an Elector's voice."
		elif corridor == "request_protocol_basis":
			corridor_line = "Othric's office supplied its protocol citation and recipient category. It did not determine parentage, succession or Eveline's private relationship."
		elif corridor == "request_intelligence_provenance":
			corridor_line = "Mirena's return separates one recorded observation from an unverified inference. Her source remains protected and the inference remains unproved."
		title = "THE SILVER THAW · THE NAME IN THE MARGIN"
		subtitle = "Campaign Day %d · Blackthorne Keep · Dynastic Register and family table" % cs.campaign_day
		body = "%s A later courtesy circular praises Darian as a 'future sovereign' and places his name beside the Valedorn claimant Prince Edric Aldricson. The wording is flattering, but it has no legal force. Edric's direct-line claim concerns the Lion Throne under Valedorn's succession process; Lord Corvin Garamov's place belongs to House Garamov's registered collateral line; Darian is Eldar's acknowledged natural son and has no automatic succession right. These are three different legal positions, not one contest for one chair. Serella remains the established House heir and Keeper of the Dynastic Register. Darian is thirteen, an instructed student, not a claimant, officer, spy or Banner recruit. The earlier market-day crossbow attempt in which Ser Roland Ashcombe took the bolt remains a past attack; no new attempt or assassin identity is inferred. Decide how the boy is included in the answer without making him carry an adult political burden."
		choices = [
			{
				"label": "Let Serella Explain the Registered Order to Darian Privately",
				"silver_thaw_stage": 2, "silver_thaw_choice": "serella_explains_register",
				"silver_thaw_counterparty": "Serella Garamov and Darian Garamov",
				"silver_thaw_obligation": "Explain acknowledgement, the existing heir order and the difference between family belonging and legal succession; make no amendment to the Register.",
				"note": "The Silver Thaw: Serella explained the existing Register to Darian privately. His acknowledged family status and Serella's heirship remain unchanged."
			},
			{
				"label": "Let Darian Draft a Personal Reply Under Parental and Preceptor Supervision",
				"silver_thaw_stage": 2, "silver_thaw_choice": "darian_writes_personal_reply",
				"silver_thaw_counterparty": "Darian Garamov, with Eldar, Eveline and Edran Thalen",
				"silver_thaw_obligation": "Mark the draft as personal and unsent; review its wording with his parents and Edran. It is not an official instruction, appointment or succession instrument.",
				"note": "The Silver Thaw: Darian prepared a supervised personal draft and did not send it as an official dispatch. No command, office, military status or succession right was created."
			},
			{
				"label": "Have Eldar and Eveline Answer; Keep Darian Out of Official Correspondence",
				"silver_thaw_stage": 2, "silver_thaw_choice": "eldar_declines_direct_contact",
				"silver_thaw_counterparty": "Eldar Garamov and Lady Eveline Rosenthal",
				"silver_thaw_obligation": "Adults answer the official correspondence; Darian remains informed as a family member but is not made a diplomatic instrument.",
				"note": "The Silver Thaw: Eldar and Eveline answered through their existing authority and kept Darian outside official correspondence. His family standing and legal status did not change."
			}
		]
	return {
		"id": "silver_thaw_%02d" % stage,
		"title": title,
		"subtitle": subtitle,
		"body": body,
		"choices": choices
	}

static func _can_resolve_silver_thaw_choice(cs: Node, choice: Dictionary) -> bool:
	var stage: int = int(choice.get("silver_thaw_stage", -1))
	var choice_id: String = str(choice.get("silver_thaw_choice", ""))
	if stage < 0 or stage >= SILVER_THAW_STAGE_COUNT:
		return false
	if stage != int(cs.silver_thaw_state.get("stage", 0)) or stage != int(cs.silver_thaw_state.get("pending_stage", -1)):
		return false
	if not (SILVER_THAW_STAGE_CHOICE_IDS[stage] as Array).has(choice_id):
		return false
	if int(choice.get("sm", 0)) != 0 or int(choice.get("grain", 0)) != 0:
		return false
	var permitted_keys: Array[String] = [
		"label", "silver_thaw_stage", "silver_thaw_choice",
		"silver_thaw_counterparty", "silver_thaw_obligation", "note"
	]
	for key_v: Variant in choice.keys():
		if not permitted_keys.has(str(key_v)):
			return false
	return not str(choice.get("silver_thaw_counterparty", "")).strip_edges().is_empty() and not str(choice.get("silver_thaw_obligation", "")).strip_edges().is_empty()

static func _resolve_silver_thaw_choice(cs: Node, choice: Dictionary) -> void:
	var stage: int = int(choice.get("silver_thaw_stage", -1))
	var choice_id: String = str(choice.get("silver_thaw_choice", ""))
	var history: Array = cs.silver_thaw_state.get("choice_history", []) as Array
	history.append({"stage": stage, "day": cs.campaign_day, "choice_id": choice_id})
	cs.silver_thaw_state["choice_history"] = history.slice(maxi(0, history.size() - SILVER_THAW_STAGE_COUNT), history.size())
	var ledger: Array = cs.silver_thaw_state.get("obligation_ledger", []) as Array
	ledger.append({
		"day": cs.campaign_day,
		"counterparty": str(choice.get("silver_thaw_counterparty", "")).strip_edges(),
		"obligation": str(choice.get("silver_thaw_obligation", "")).strip_edges()
	})
	cs.silver_thaw_state["obligation_ledger"] = ledger.slice(maxi(0, ledger.size() - SILVER_THAW_STAGE_COUNT), ledger.size())

	if stage == 0:
		cs.silver_thaw_state["opening_choice"] = choice_id
		match choice_id:
			"eveline_reviews_own_letters":
				cs.silver_thaw_state["status"] = "private_review_requested"
			"odran_corroborates_receipts":
				cs.silver_thaw_state["status"] = "independent_corroboration_requested"
			"hold_for_silvercross_reply":
				cs.silver_thaw_state["status"] = "reply_held"
		cs.silver_thaw_state["stage"] = 1
		cs.silver_thaw_state["pending_stage"] = -1
		cs.silver_thaw_state["next_offer_day"] = cs.campaign_day + SILVER_THAW_INTERVAL_DAYS
		cs.add_chronicle("The Silver Thaw: the opening response was recorded as %s. The packet's missing enclosure remains unresolved; Eveline's parental and envoy roles remain distinct." % choice_id)
	elif stage == 1:
		cs.silver_thaw_state["corridor_choice"] = choice_id
		match choice_id:
			"eveline_issues_bounded_reply":
				cs.silver_thaw_state["status"] = "bounded_envoy_reply"
			"request_protocol_basis":
				cs.silver_thaw_state["status"] = "protocol_basis_requested"
			"request_intelligence_provenance":
				cs.silver_thaw_state["status"] = "intelligence_provenance_requested"
		cs.silver_thaw_state["stage"] = 2
		cs.silver_thaw_state["pending_stage"] = -1
		cs.silver_thaw_state["next_offer_day"] = cs.campaign_day + SILVER_THAW_INTERVAL_DAYS
		cs.add_chronicle("The Silver Thaw: the Silvercross response path was recorded as %s. No Elector vote, treaty authority or political finding was created." % choice_id)
	else:
		cs.silver_thaw_state["final_choice"] = choice_id
		match choice_id:
			"serella_explains_register":
				cs.silver_thaw_state["status"] = "register_explained"
			"darian_writes_personal_reply":
				cs.silver_thaw_state["status"] = "personal_reply_drafted_not_sent"
			"eldar_declines_direct_contact":
				cs.silver_thaw_state["status"] = "parental_reply_only"
		cs.silver_thaw_state["stage"] = SILVER_THAW_STAGE_COUNT
		cs.silver_thaw_state["pending_stage"] = -1
		cs.add_chronicle("The Silver Thaw closed as %s. Darian remains an acknowledged son without automatic succession; Serella remains the established heir, and Eveline remains an independent co-parent and bounded envoy." % str(cs.silver_thaw_state.get("status", "")))
	cs.silver_thaw_state["last_resolved_day"] = cs.campaign_day
