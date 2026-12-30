extends RefCounted
## EighthMeasure — Archived pre-opening civil/archival story module.

const EIGHTH_MEASURE_FIRST_DAY: int = 33
const EIGHTH_MEASURE_STAGE_COUNT: int = 2
const EIGHTH_MEASURE_INTERVAL_DAYS: int = 2
const EIGHTH_MEASURE_RELEASE_TONNES: int = 8
const EIGHTH_MEASURE_OPENING_CHOICES: Array = ["commission_receiver_recount", "release_capped_eight", "hold_for_original"]
const EIGHTH_MEASURE_FOLLOWUP_CHOICES: Array = ["release_after_count", "archive_count_no_release", "request_source_review", "fund_return_receipt", "record_dispatch_only", "suspend_further_release", "commission_second_recount", "release_on_provisional", "maintain_hold"]
const EIGHTH_MEASURE_STATUS_VALUES: Array = ["not_started", "count_pending", "dispatched_unverified", "recipient_acknowledged", "counted_no_release", "source_review_requested", "suspended_pending_receipt", "recount_ordered", "held_pending_source", "legacy_migrated_not_retroactive"]

static func _default_eighth_measure_state() -> Dictionary:
	return {
		"stage": 0, "next_offer_day": EIGHTH_MEASURE_FIRST_DAY,
		"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
		"opening_choice": "", "final_choice": "", "released_tonnes": 0,
		"status": "not_started", "choice_history": []
	}

static func _sanitize_eighth_measure_state(cs: Node, raw: Variant) -> Dictionary:
	var state: Dictionary = _default_eighth_measure_state()
	if typeof(raw) != TYPE_DICTIONARY:
		# A save created before this story existed must not have its later campaign
		# interrupted by an event that did not exist when that save was made.
		if cs.campaign_day >= EIGHTH_MEASURE_FIRST_DAY:
			state["stage"] = EIGHTH_MEASURE_STAGE_COUNT
			state["next_offer_day"] = cs.campaign_day + 1
			state["status"] = "legacy_migrated_not_retroactive"
		return state
	var source: Dictionary = raw as Dictionary
	var stage: int = clampi(int(source.get("stage", 0)), 0, EIGHTH_MEASURE_STAGE_COUNT)
	state["stage"] = stage
	state["next_offer_day"] = maxi(EIGHTH_MEASURE_FIRST_DAY, int(source.get("next_offer_day", EIGHTH_MEASURE_FIRST_DAY)))
	state["last_offer_day"] = clampi(int(source.get("last_offer_day", 0)), 0, cs.campaign_day)
	state["last_resolved_day"] = clampi(int(source.get("last_resolved_day", 0)), 0, cs.campaign_day)
	var pending: int = int(source.get("pending_stage", -1))
	state["pending_stage"] = pending if pending == stage and stage < EIGHTH_MEASURE_STAGE_COUNT else -1
	var opening: String = str(source.get("opening_choice", ""))
	state["opening_choice"] = opening if EIGHTH_MEASURE_OPENING_CHOICES.has(opening) else ""
	var final_choice: String = str(source.get("final_choice", ""))
	state["final_choice"] = final_choice if EIGHTH_MEASURE_FOLLOWUP_CHOICES.has(final_choice) else ""
	state["released_tonnes"] = clampi(int(source.get("released_tonnes", 0)), 0, EIGHTH_MEASURE_RELEASE_TONNES)
	var status: String = str(source.get("status", "not_started"))
	state["status"] = status if EIGHTH_MEASURE_STATUS_VALUES.has(status) else "not_started"
	var history: Array = []
	var seen: Dictionary = {}
	var raw_history: Variant = source.get("choice_history", [])
	if typeof(raw_history) == TYPE_ARRAY:
		for record_v: Variant in raw_history:
			if typeof(record_v) != TYPE_DICTIONARY:
				continue
			var record: Dictionary = record_v as Dictionary
			var event_stage: int = int(record.get("stage", -1))
			var event_day: int = int(record.get("day", 0))
			var choice_id: String = str(record.get("choice_id", ""))
			var valid_id: bool = EIGHTH_MEASURE_OPENING_CHOICES.has(choice_id) if event_stage == 0 else EIGHTH_MEASURE_FOLLOWUP_CHOICES.has(choice_id)
			if event_stage < 0 or event_stage >= stage or event_day < 1 or event_day > cs.campaign_day or not valid_id or seen.has(event_stage):
				continue
			seen[event_stage] = true
			history.append({"stage": event_stage, "day": event_day, "choice_id": choice_id})
	history.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("stage", 0)) < int(b.get("stage", 0)))
	state["choice_history"] = history.slice(maxi(0, history.size() - EIGHTH_MEASURE_STAGE_COUNT), history.size())
	return state

static func _eighth_measure_choice_at(cs: Node, stage: int) -> String:
	for record_v: Variant in cs.eighth_measure.get("choice_history", []):
		if typeof(record_v) != TYPE_DICTIONARY:
			continue
		var record: Dictionary = record_v as Dictionary
		if int(record.get("stage", -1)) == stage:
			return str(record.get("choice_id", ""))
	return ""

static func offer_eighth_measure_dispatch(cs: Node, force_reoffer: bool = false) -> void:
	var stage: int = int(cs.eighth_measure.get("stage", 0))
	if cs.campaign_day < EIGHTH_MEASURE_FIRST_DAY or cs.campaign_day < int(cs.eighth_measure.get("next_offer_day", EIGHTH_MEASURE_FIRST_DAY)):
		return
	if stage >= EIGHTH_MEASURE_STAGE_COUNT:
		return
	if int(cs.halvar_reckoning.get("stage", 0)) < cs.HALVAR_RECKONING_STAGE_COUNT or int(cs.halvar_reckoning.get("pending_stage", -1)) >= 0:
		return
	var pending: int = int(cs.eighth_measure.get("pending_stage", -1))
	if pending >= 0 and pending != stage:
		return
	if not force_reoffer and pending == stage:
		return
	if not force_reoffer and int(cs.eighth_measure.get("last_offer_day", 0)) == cs.campaign_day:
		return
	var dispatch: Dictionary = _build_eighth_measure_dispatch(cs, stage)
	if dispatch.is_empty():
		return
	cs.eighth_measure["pending_stage"] = stage
	cs.eighth_measure["last_offer_day"] = cs.campaign_day
	cs.speed = 0
	cs.dispatch_offered.emit(dispatch)
	cs.state_changed.emit()

static func _build_eighth_measure_dispatch(cs: Node, stage: int) -> Dictionary:
	var choices: Array = []
	var body: String = ""
	var title: String = ""
	var subtitle: String = ""
	if stage == 0:
		title = "THE EIGHTH MEASURE · WHAT THE LEDGER CANNOT FEED"
		subtitle = "Campaign Day %d · Blackthorne Keep · Civil Provision and Register" % cs.campaign_day
		body = "A petition from one of the Domain's twelve hamlets reaches Aliya's civil office. Its return names food held at a receiving store, but the period covered by the count is unclear and the original handover sheet is absent. The shared Blackthorne reserve currently stands at %s tonnes; that figure does not tell the Regent what has reached a household, what remains fit to eat, or how long the local store can last. Aliya asks for a bounded answer before the next distribution. Serella will not enter a copied summary as a final receipt. The Standing Regency Writ is not presumed active: its separate incapacity/imprisonment or fourteen-day absence-and-unreachability trigger must be met. The player makes any sovereign reserve decision; Aliya defines the civil terms, Serella preserves authority and provenance, and the existing store officers retain physical custody. Any silver cost is booked through Ysabet Marlowe's treasury remit. The first seven measures can describe the grain. The eighth asks whether the intended household has actually received usable provision. No theft, spoilage or deliberate obstruction is established." % UITokens.format_int(cs.winter_grain_t)
		if cs.treasury_sm >= 18:
			choices.append({"label": "Commission a Witnessed Recount and Recipient-Roll Check (−18 SM)", "sm": -18, "required_sm": 18, "eighth_measure_stage": 0, "eighth_measure_choice": "commission_receiver_recount", "note": "The Eighth Measure: Aliya authorised a witnessed recount and recipient-roll check (−18 SM). Serella kept the missing original and final receipt distinct; no cause was presumed."})
		if cs.winter_grain_t >= EIGHTH_MEASURE_RELEASE_TONNES:
			choices.append({"label": "Issue a Capped Civil Release (−8 t from Existing Reserve)", "grain": -EIGHTH_MEASURE_RELEASE_TONNES, "required_grain": EIGHTH_MEASURE_RELEASE_TONNES, "eighth_measure_stage": 0, "eighth_measure_choice": "release_capped_eight", "note": "The Eighth Measure: the sovereign approved one capped 8-tonne release from the existing Domain reserve on Aliya's civil recommendation. Stock was debited at issue; delivery to the hamlet remains unconfirmed until a recipient receipt returns."})
		choices.append({"label": "Hold the Promise; Request the Original Handover Sheet", "sm": 0, "eighth_measure_stage": 0, "eighth_measure_choice": "hold_for_original", "note": "The Eighth Measure: no grain was released. Aliya requested the original handover sheet and Serella preserved the entry as provisional; the petition was not dismissed."})
	else:
		var opening: String = str(cs.eighth_measure.get("opening_choice", ""))
		title = "THE EIGHTH MEASURE · THE RECEIPT THAT IS STILL DUE"
		subtitle = "Campaign Day %d · Blackthorne Keep · Follow-up and Recipient Acknowledgement" % cs.campaign_day
		if opening == "commission_receiver_recount":
			body = "The witnessed recount establishes the quantity present at the inspected store, but the copy still does not show when the receiving period began or whether the same quantity reached the hamlet. A count is not a household receipt. Aliya can recommend a bounded civil release for the sovereign's approval, ask the originating office to complete its source record, or close the recount without pretending the distribution has been solved. The Writ is not treated as active unless its established trigger has been met. Serella will register the instrument and its limits; she does not decide civil allocation."
			if cs.winter_grain_t >= EIGHTH_MEASURE_RELEASE_TONNES:
				choices.append({"label": "Release 8 t Under a Separately Numbered Civil Warrant (−8 t)", "grain": -EIGHTH_MEASURE_RELEASE_TONNES, "required_grain": EIGHTH_MEASURE_RELEASE_TONNES, "eighth_measure_stage": 1, "eighth_measure_choice": "release_after_count", "note": "The Eighth Measure: after the witnessed count, the sovereign approved a separately numbered 8-tonne civil release on Aliya's recommendation. The central reserve was debited; receipt at the hamlet is not yet confirmed."})
			choices.append({"label": "Close the Recount; Make No Distribution Claim", "eighth_measure_stage": 1, "eighth_measure_choice": "archive_count_no_release", "note": "The Eighth Measure: the witnessed store count was preserved without a grain release. The receiving household's usable provision remains unverified."})
			if cs.treasury_sm >= 12:
				choices.append({"label": "Fund a Source Return for the Missing Period and Handover (−12 SM)", "sm": -12, "required_sm": 12, "eighth_measure_stage": 1, "eighth_measure_choice": "request_source_review", "note": "The Eighth Measure: a return courier was funded to retrieve the dated source and handover record (−12 SM). No inventory was adjusted and no receipt was invented."})
		elif opening == "release_capped_eight":
			body = "The 8 tonnes were deducted from the shared reserve when the civil warrant was issued. The dispatch copy records that the load left the store; the hamlet's signed acknowledgement has not returned. Aliya will not deny the urgent release simply because the paperwork is late, but she will not promise a second load against the same unverified receipt. Serella has entered the event as dispatched, not delivered. The disagreement is about the sentence the record can support, not the friendship between the women."
			if cs.treasury_sm >= 12:
				choices.append({"label": "Pay for the Return Courier and Signed Recipient Acknowledgement (−12 SM)", "sm": -12, "required_sm": 12, "eighth_measure_stage": 1, "eighth_measure_choice": "fund_return_receipt", "note": "The Eighth Measure: Ysabet's treasury office funded a return courier (−12 SM), which brought back the recipient's signed acknowledgement for the single 8-tonne release. The record now supports receipt of that load only; it does not prove the hamlet's whole winter need was met."})
			choices.append({"label": "Record Dispatch Only; Leave the Receipt Outstanding", "eighth_measure_stage": 1, "eighth_measure_choice": "record_dispatch_only", "note": "The Eighth Measure: Serella recorded the 8-tonne load as dispatched while its recipient acknowledgement remained outstanding. No delivery finding was entered."})
			choices.append({"label": "Suspend Further Releases Until the First Receipt Is Reconciled", "eighth_measure_stage": 1, "eighth_measure_choice": "suspend_further_release", "note": "The Eighth Measure: Aliya suspended additional releases against the unresolved dispatch. The first 8 tonnes remain deducted; the receipt is still outstanding."})
		else:
			body = "The original source has not arrived, and no grain has left the shared reserve. The petition remains open. The player can commission a second independent count, approve one tightly bounded civil release on Aliya's recommendation while marking the source provisional, or maintain the hold and ask the originating office for the original sheet. Serella's register will show the choice and the missing condition without turning either into an accusation."
			if cs.treasury_sm >= 18:
				choices.append({"label": "Commission an Independent Recount (−18 SM)", "sm": -18, "required_sm": 18, "eighth_measure_stage": 1, "eighth_measure_choice": "commission_second_recount", "note": "The Eighth Measure: a second independent recount was commissioned (−18 SM). It can confirm the store count; it cannot substitute for the recipient's acknowledgement."})
			if cs.winter_grain_t >= EIGHTH_MEASURE_RELEASE_TONNES:
				choices.append({"label": "Release 8 t on a Provisional Civil Account (−8 t)", "grain": -EIGHTH_MEASURE_RELEASE_TONNES, "required_grain": EIGHTH_MEASURE_RELEASE_TONNES, "eighth_measure_stage": 1, "eighth_measure_choice": "release_on_provisional", "note": "The Eighth Measure: the sovereign approved a capped 8-tonne release on a provisional civil account at Aliya's recommendation. The reserve was debited; delivery remains unverified pending the recipient's acknowledgement."})
			choices.append({"label": "Maintain the Hold; Keep the Source Request Open", "eighth_measure_stage": 1, "eighth_measure_choice": "maintain_hold", "note": "The Eighth Measure: no release was made and the source request remained open. The account stayed provisional without assigning blame."})
	return {
		"id": "eighth_measure_%02d" % stage,
		"title": title,
		"subtitle": subtitle,
		"body": body,
		"choices": choices
	}

static func _can_resolve_eighth_measure_choice(cs: Node, choice: Dictionary) -> bool:
	var stage: int = int(choice.get("eighth_measure_stage", -1))
	var choice_id: String = str(choice.get("eighth_measure_choice", ""))
	if stage < 0 or stage >= EIGHTH_MEASURE_STAGE_COUNT:
		return false
	if stage != int(cs.eighth_measure.get("stage", 0)) or stage != int(cs.eighth_measure.get("pending_stage", -1)):
		return false
	var allowed: bool = EIGHTH_MEASURE_OPENING_CHOICES.has(choice_id) if stage == 0 else EIGHTH_MEASURE_FOLLOWUP_CHOICES.has(choice_id)
	if not allowed:
		return false
	if cs.treasury_sm < int(choice.get("required_sm", 0)) or cs.winter_grain_t < int(choice.get("required_grain", 0)):
		return false
	return true

static func _resolve_eighth_measure_choice(cs: Node, choice: Dictionary) -> void:
	var stage: int = int(choice.get("eighth_measure_stage", -1))
	var choice_id: String = str(choice.get("eighth_measure_choice", ""))
	var history: Array = cs.eighth_measure.get("choice_history", []) as Array
	history.append({"stage": stage, "day": cs.campaign_day, "choice_id": choice_id})
	cs.eighth_measure["choice_history"] = history.slice(maxi(0, history.size() - EIGHTH_MEASURE_STAGE_COUNT), history.size())
	if stage == 0:
		cs.eighth_measure["opening_choice"] = choice_id
		if choice_id == "commission_receiver_recount":
			cs.eighth_measure["status"] = "count_pending"
		elif choice_id == "release_capped_eight":
			cs.eighth_measure["released_tonnes"] = EIGHTH_MEASURE_RELEASE_TONNES
			cs.eighth_measure["status"] = "dispatched_unverified"
		else:
			cs.eighth_measure["status"] = "held_pending_source"
		cs.eighth_measure["stage"] = 1
		cs.eighth_measure["pending_stage"] = -1
		cs.eighth_measure["next_offer_day"] = cs.campaign_day + EIGHTH_MEASURE_INTERVAL_DAYS
	else:
		cs.eighth_measure["final_choice"] = choice_id
		match choice_id:
			"release_after_count", "release_on_provisional":
				cs.eighth_measure["released_tonnes"] = EIGHTH_MEASURE_RELEASE_TONNES
				cs.eighth_measure["status"] = "dispatched_unverified"
			"fund_return_receipt":
				cs.eighth_measure["status"] = "recipient_acknowledged"
			"archive_count_no_release":
				cs.eighth_measure["status"] = "counted_no_release"
			"request_source_review":
				cs.eighth_measure["status"] = "source_review_requested"
			"record_dispatch_only":
				cs.eighth_measure["status"] = "dispatched_unverified"
			"suspend_further_release":
				cs.eighth_measure["status"] = "suspended_pending_receipt"
			"commission_second_recount":
				cs.eighth_measure["status"] = "recount_ordered"
			"maintain_hold":
				cs.eighth_measure["status"] = "held_pending_source"
		cs.eighth_measure["stage"] = EIGHTH_MEASURE_STAGE_COUNT
		cs.eighth_measure["pending_stage"] = -1
		cs.eighth_measure["last_resolved_day"] = cs.campaign_day
		cs.add_chronicle("The Eighth Measure closed as %s; %d tonnes were released from the shared reserve and no unreceived grain was added." % [str(cs.eighth_measure.get("status", "")), int(cs.eighth_measure.get("released_tonnes", 0))])
	if stage == 0:
		cs.eighth_measure["last_resolved_day"] = cs.campaign_day
		cs.add_chronicle("The Eighth Measure advanced to its recipient-record decision; %d tonnes have been released from the shared reserve." % int(cs.eighth_measure.get("released_tonnes", 0)))
