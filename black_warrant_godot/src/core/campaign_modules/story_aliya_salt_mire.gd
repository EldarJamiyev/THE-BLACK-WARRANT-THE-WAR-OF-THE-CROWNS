extends RefCounted
## AliyaSaltMire — Archived pre-opening Salt-Mire custody inquiry module.

const ALIYA_SALT_MIRE_FIRST_DAY: int = 183
const ALIYA_SALT_MIRE_STAGE_COUNT: int = 3
const ALIYA_SALT_MIRE_INTERVAL_DAYS: int = 42
const ALIYA_SALT_MIRE_STAGE_LOCATIONS: Array[String] = ["blackthorne_keep", "redmill_market", "blackthorne_keep"]
const ALIYA_SALT_MIRE_OPENING_CHOICES: Array[String] = ["commission_chain_audit", "protect_witness_names", "hold_for_origin"]
const ALIYA_SALT_MIRE_REDFORD_CHOICES: Array[String] = ["match_three_columns", "witness_mara_tally", "preserve_conflict"]
const ALIYA_SALT_MIRE_FINAL_CHOICES: Array[String] = ["refer_limited_record", "seal_private_archive", "invite_voluntary_testimony"]
const ALIYA_SALT_MIRE_STATUSES: Array[String] = ["not_started", "source_review_open", "names_protected", "source_pending", "partial_correspondence", "mismatch_preserved", "record_referred", "archive_sealed", "testimony_invited", "legacy_migrated_not_retroactive"]

static func _default_aliya_salt_mire_state() -> Dictionary:
	return {
		"stage": 0, "next_offer_day": ALIYA_SALT_MIRE_FIRST_DAY,
		"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
		"opening_choice": "", "red_ford_choice": "", "final_choice": "",
		"source_quality": 0, "tally_quality": 0, "route_assessment": "not_examined",
		"status": "not_started", "choice_history": []
	}

static func _sanitize_aliya_salt_mire_state(cs: Node, raw: Variant) -> Dictionary:
	var state: Dictionary = _default_aliya_salt_mire_state()
	if typeof(raw) != TYPE_DICTIONARY:
		if cs.campaign_day >= ALIYA_SALT_MIRE_FIRST_DAY:
			state["stage"] = ALIYA_SALT_MIRE_STAGE_COUNT
			state["next_offer_day"] = cs.campaign_day + 1
			state["status"] = "legacy_migrated_not_retroactive"
		return state
	var source: Dictionary = raw as Dictionary
	var stage: int = clampi(int(source.get("stage", 0)), 0, ALIYA_SALT_MIRE_STAGE_COUNT)
	state["stage"] = stage
	state["next_offer_day"] = maxi(ALIYA_SALT_MIRE_FIRST_DAY, int(source.get("next_offer_day", ALIYA_SALT_MIRE_FIRST_DAY)))
	state["last_offer_day"] = clampi(int(source.get("last_offer_day", 0)), 0, cs.campaign_day)
	state["last_resolved_day"] = clampi(int(source.get("last_resolved_day", 0)), 0, cs.campaign_day)
	var pending: int = int(source.get("pending_stage", -1))
	state["pending_stage"] = pending if pending == stage and stage < ALIYA_SALT_MIRE_STAGE_COUNT else -1
	var opening: String = str(source.get("opening_choice", ""))
	state["opening_choice"] = opening if ALIYA_SALT_MIRE_OPENING_CHOICES.has(opening) else ""
	var red_ford: String = str(source.get("red_ford_choice", ""))
	state["red_ford_choice"] = red_ford if ALIYA_SALT_MIRE_REDFORD_CHOICES.has(red_ford) else ""
	var final_choice: String = str(source.get("final_choice", ""))
	state["final_choice"] = final_choice if ALIYA_SALT_MIRE_FINAL_CHOICES.has(final_choice) else ""
	state["source_quality"] = clampi(int(source.get("source_quality", 0)), 0, 2)
	state["tally_quality"] = clampi(int(source.get("tally_quality", 0)), 0, 2)
	var assessment: String = str(source.get("route_assessment", "not_examined"))
	state["route_assessment"] = assessment if assessment in ["not_examined", "unresolved", "limited_correspondence"] else "unresolved"
	var status: String = str(source.get("status", "not_started"))
	state["status"] = status if ALIYA_SALT_MIRE_STATUSES.has(status) else "not_started"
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
			var allowed: bool = ALIYA_SALT_MIRE_OPENING_CHOICES.has(choice_id) if event_stage == 0 else (ALIYA_SALT_MIRE_REDFORD_CHOICES.has(choice_id) if event_stage == 1 else ALIYA_SALT_MIRE_FINAL_CHOICES.has(choice_id))
			if event_stage < 0 or event_stage >= stage or event_day < 1 or event_day > cs.campaign_day or not allowed or seen.has(event_stage):
				continue
			seen[event_stage] = true
			history.append({"stage": event_stage, "day": event_day, "choice_id": choice_id})
	history.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("stage", 0)) < int(b.get("stage", 0)))
	state["choice_history"] = history.slice(maxi(0, history.size() - ALIYA_SALT_MIRE_STAGE_COUNT), history.size())
	return state

static func _aliya_salt_mire_other_dispatch_pending(cs: Node) -> bool:
	return (
		int(cs.halvar_reckoning.get("pending_stage", -1)) >= 0
		or int(cs.eighth_measure.get("pending_stage", -1)) >= 0
		or int(cs.valedorn_rivalry.get("pending_stage", -1)) >= 0
		or int(cs.four_ledgers_state.get("pending_stage", -1)) >= 0
		or int(cs.weir_ford_state.get("pending_stage", -1)) >= 0
		or int(cs.black_stair_rivalry.get("pending_stage", -1)) >= 0
		or int(cs.sanctuary_cold_war.get("pending_stage", -1)) >= 0
		or int(cs.three_seal_crisis.get("pending_stage", -1)) >= 0
		or int(cs.silver_thaw_state.get("pending_stage", -1)) >= 0
		or int(cs.six_character_cycle.get("pending_stage", -1)) >= 0
		or int(cs.winter_broken_measures.get("pending_stage", -1)) >= 0
		or int(cs.five_accounts_state.get("pending_stage", -1)) >= 0
		or cs._has_pending_ten_character_story()
	)

static func offer_aliya_salt_mire_dispatch(cs: Node, force_reoffer: bool = false) -> void:
	var stage: int = int(cs.aliya_salt_mire.get("stage", 0))
	if stage >= ALIYA_SALT_MIRE_STAGE_COUNT:
		return
	if cs.campaign_day < ALIYA_SALT_MIRE_FIRST_DAY or cs.campaign_day < int(cs.aliya_salt_mire.get("next_offer_day", ALIYA_SALT_MIRE_FIRST_DAY)):
		return
	if _aliya_salt_mire_other_dispatch_pending(cs):
		return
	if stage < 0 or stage >= ALIYA_SALT_MIRE_STAGE_LOCATIONS.size():
		return
	if cs.player_location_id != ALIYA_SALT_MIRE_STAGE_LOCATIONS[stage]:
		return
	var pending: int = int(cs.aliya_salt_mire.get("pending_stage", -1))
	if pending >= 0 and pending != stage:
		return
	if not force_reoffer and pending == stage:
		return
	if not force_reoffer and int(cs.aliya_salt_mire.get("last_offer_day", 0)) == cs.campaign_day:
		return
	var dispatch: Dictionary = _build_aliya_salt_mire_dispatch(cs, stage)
	if dispatch.is_empty():
		return
	cs.aliya_salt_mire["pending_stage"] = stage
	cs.aliya_salt_mire["last_offer_day"] = cs.campaign_day
	cs.speed = 0
	cs.dispatch_offered.emit(dispatch)
	cs.state_changed.emit()

static func _build_aliya_salt_mire_dispatch(cs: Node, stage: int) -> Dictionary:
	var choices: Array = []
	var title: String = ""
	var subtitle: String = ""
	var body: String = ""
	if stage == 0:
		title = "THE SALT-MIRE REGISTER · A LINE WITHOUT A NAME"
		subtitle = "Campaign Day %d · Blackthorne Keep · Restricted Custody Extract" % cs.campaign_day
		body = "A copied custody extract reaches Aliya through the existing archive review. It records a Salt-Mire holding entry and a later transfer notation toward the Red Ford, but the source seal, date range and originating office have not yet been matched. Several prisoner-name fields are blank or obscured. The paper does not prove who was held, who moved, whether the transfer occurred, or who ordered it. Aliya asks for a source audit that preserves the names of former captives until their consent and identity can be established. Eldar offers access to the records and waits for her decision; he does not take the inquiry from her or turn the sovereign seal into a private command. Their marriage is not the reason the record is credible. Their trust is why they can disagree about how to protect the people it may concern."
		choices.append({"label": "Commission a Chain-of-Custody Audit (−18 SM)", "sm": -18, "required_sm": 18, "aliya_salt_mire_stage": 0, "aliya_salt_mire_choice": "commission_chain_audit", "note": "Salt-Mire: an independent chain-of-custody audit was commissioned (−18 SM). The copied extract remains unverified; no former captive was identified and no accusation was made."})
		choices.append({"label": "Protect Unverified Names; Request a Redacted Source Copy (−12 SM)", "sm": -12, "required_sm": 12, "aliya_salt_mire_stage": 0, "aliya_salt_mire_choice": "protect_witness_names", "note": "Salt-Mire: a redacted source copy was requested (−12 SM). Personal names remain restricted while provenance is checked; no identity, transfer or wrongdoing was established."})
		choices.append({"label": "Hold the Extract Until Its Origin Is Supplied", "sm": 0, "aliya_salt_mire_stage": 0, "aliya_salt_mire_choice": "hold_for_origin", "note": "Salt-Mire: the copied extract was held pending its originating record. No inquiry finding, identity or accusation was entered."})
	elif stage == 1:
		title = "THE RED FORD TALLY · THREE COLUMNS, NO VERDICT"
		subtitle = "Campaign Day %d · Redmill Market · Independent Weight and Date Comparison" % cs.campaign_day
		var opening: String = str(cs.aliya_salt_mire.get("opening_choice", ""))
		if opening == "commission_chain_audit":
			body = "The delayed source return contains a better custody copy, but its transfer marks still lack a receiving signature. At Redmill Market, Mara Venn can compare the dates and declared weights against the independent tally associated with the Red Ford traffic. A match can support a limited correspondence between records. It cannot identify a prisoner, prove a route was completed, or name a responsible official."
		elif opening == "protect_witness_names":
			body = "The redacted copy has arrived with the source wrapper preserved separately. Mara Venn's Red-Ford tally can be compared without exposing the obscured names. Aliya refuses to make privacy conditional on whether the figures support her preferred conclusion. A matching date or weight can narrow a question; it cannot identify a former captive or prove the transfer."
		else:
			body = "The originating copy has arrived after the six-week interval. The extract still does not establish the names or receiving office. Mara Venn can compare the Red-Ford market tally as an independent record, but the player may preserve the conflict rather than force two incomplete sources to agree."
		choices.append({"label": "Match the Custody, Date and Weight Columns (−20 SM)", "sm": -20, "required_sm": 20, "aliya_salt_mire_stage": 1, "aliya_salt_mire_choice": "match_three_columns", "note": "Red Ford: the custody extract and Mara Venn's independent tally were compared across dates and weights (−20 SM). The comparison supports only limited correspondence, not a completed transfer or an identified prisoner."})
		choices.append({"label": "Take a Witnessed Copy of Mara's Existing Tally (−14 SM)", "sm": -14, "required_sm": 14, "aliya_salt_mire_stage": 1, "aliya_salt_mire_choice": "witness_mara_tally", "note": "Red Ford: a witnessed copy of Mara Venn's existing market tally was obtained (−14 SM). The copied record remains independent of the custody extract; no route or identity was proven."})
		choices.append({"label": "Preserve the Conflicting Entries Without Reconciliation", "sm": 0, "aliya_salt_mire_stage": 1, "aliya_salt_mire_choice": "preserve_conflict", "note": "Red Ford: the differing dates and quantities were preserved as separate entries. No unsupported reconciliation, route claim or accusation was entered."})
	else:
		title = "THE HOUSEHOLD LEDGER · WHAT LOVE DOES NOT AUTHORIZE"
		subtitle = "Campaign Day %d · Blackthorne Keep · Restricted Review and Disposition" % cs.campaign_day
		var source_quality: int = int(cs.aliya_salt_mire.get("source_quality", 0))
		var tally_quality: int = int(cs.aliya_salt_mire.get("tally_quality", 0))
		body = "Aliya and Eldar review the record together in the household chamber. The source is %s; the Red-Ford comparison is %s. Taken together, the papers may support a limited correspondence between a Salt-Mire custody entry and traffic recorded near the Red Ford. They still do not establish the identity of any former captive, prove the transfer was completed, identify an order-giver, or exonerate or condemn any person. Aliya asks that the household protect the people represented by the blank spaces, not turn their absence into a story convenient to the powerful. Eldar tells her that he will stand beside her, not decide for her. The player chooses a lawful next step; no branch supplies a verdict." % [("reviewed" if source_quality > 0 else "held without audit"), ("partially matched" if tally_quality > 0 else "unreconciled")]
		choices.append({"label": "Refer a Qualified, Redacted Record to the Existing High Court (−24 SM)", "sm": -24, "required_sm": 24, "aliya_salt_mire_stage": 2, "aliya_salt_mire_choice": "refer_limited_record", "note": "Salt-Mire: a qualified, redacted record was referred to the existing High Court (−24 SM). Referral is not a verdict; identities, transfer completion and responsibility remain unresolved."})
		choices.append({"label": "Seal the Source Copies in the Restricted Archive", "sm": 0, "aliya_salt_mire_stage": 2, "aliya_salt_mire_choice": "seal_private_archive", "note": "Salt-Mire: the source copies and their limits were sealed in the restricted Archive. No verdict, identity disclosure or exoneration was made."})
		choices.append({"label": "Invite Voluntary Testimony Through Existing Civil Channels (−18 SM)", "sm": -18, "required_sm": 18, "aliya_salt_mire_stage": 2, "aliya_salt_mire_choice": "invite_voluntary_testimony", "note": "Salt-Mire: a bounded invitation for voluntary testimony was issued through existing civil channels (−18 SM). No person was compelled or publicly named; no testimony or verdict is presumed to follow."})
	return {"id": "aliya_salt_mire_%02d" % stage, "title": title, "subtitle": subtitle, "body": body, "choices": choices}

static func _can_resolve_aliya_salt_mire_choice(cs: Node, choice: Dictionary) -> bool:
	var stage: int = int(choice.get("aliya_salt_mire_stage", -1))
	var choice_id: String = str(choice.get("aliya_salt_mire_choice", ""))
	if stage < 0 or stage >= ALIYA_SALT_MIRE_STAGE_COUNT:
		return false
	if stage != int(cs.aliya_salt_mire.get("stage", 0)) or stage != int(cs.aliya_salt_mire.get("pending_stage", -1)):
		return false
	if cs.campaign_day < int(cs.aliya_salt_mire.get("next_offer_day", ALIYA_SALT_MIRE_FIRST_DAY)):
		return false
	if cs.player_location_id != ALIYA_SALT_MIRE_STAGE_LOCATIONS[stage] or _aliya_salt_mire_other_dispatch_pending(cs):
		return false
	var allowed: bool = ALIYA_SALT_MIRE_OPENING_CHOICES.has(choice_id) if stage == 0 else (ALIYA_SALT_MIRE_REDFORD_CHOICES.has(choice_id) if stage == 1 else ALIYA_SALT_MIRE_FINAL_CHOICES.has(choice_id))
	if not allowed:
		return false
	var expected_cost: int = 0
	match choice_id:
		"commission_chain_audit": expected_cost = -18
		"protect_witness_names": expected_cost = -12
		"match_three_columns": expected_cost = -20
		"witness_mara_tally": expected_cost = -14
		"refer_limited_record": expected_cost = -24
		"invite_voluntary_testimony": expected_cost = -18
	if int(choice.get("sm", 0)) != expected_cost or int(choice.get("required_sm", 0)) != absi(expected_cost):
		return false
	for key_v: Variant in choice.keys():
		if str(key_v) not in ["label", "sm", "required_sm", "grain", "aliya_salt_mire_stage", "aliya_salt_mire_choice", "note"]:
			return false
	if int(choice.get("grain", 0)) != 0 or cs.treasury_sm < absi(expected_cost):
		return false
	return true

static func _resolve_aliya_salt_mire_choice(cs: Node, choice: Dictionary) -> void:
	var stage: int = int(choice.get("aliya_salt_mire_stage", -1))
	var choice_id: String = str(choice.get("aliya_salt_mire_choice", ""))
	var history: Array = cs.aliya_salt_mire.get("choice_history", []) as Array
	history.append({"stage": stage, "day": cs.campaign_day, "choice_id": choice_id})
	cs.aliya_salt_mire["choice_history"] = history.slice(maxi(0, history.size() - ALIYA_SALT_MIRE_STAGE_COUNT), history.size())
	if stage == 0:
		cs.aliya_salt_mire["opening_choice"] = choice_id
		cs.aliya_salt_mire["source_quality"] = 2 if choice_id == "commission_chain_audit" else (1 if choice_id == "protect_witness_names" else 0)
		cs.aliya_salt_mire["status"] = "source_review_open" if choice_id == "commission_chain_audit" else ("names_protected" if choice_id == "protect_witness_names" else "source_pending")
	elif stage == 1:
		cs.aliya_salt_mire["red_ford_choice"] = choice_id
		cs.aliya_salt_mire["tally_quality"] = 2 if choice_id == "match_three_columns" else (1 if choice_id == "witness_mara_tally" else 0)
		var has_correspondence: bool = int(cs.aliya_salt_mire.get("source_quality", 0)) > 0 and int(cs.aliya_salt_mire.get("tally_quality", 0)) > 0
		cs.aliya_salt_mire["route_assessment"] = "limited_correspondence" if has_correspondence else "unresolved"
		cs.aliya_salt_mire["status"] = "partial_correspondence" if has_correspondence else "mismatch_preserved"
	else:
		cs.aliya_salt_mire["final_choice"] = choice_id
		match choice_id:
			"refer_limited_record": cs.aliya_salt_mire["status"] = "record_referred"
			"seal_private_archive": cs.aliya_salt_mire["status"] = "archive_sealed"
			"invite_voluntary_testimony": cs.aliya_salt_mire["status"] = "testimony_invited"
		cs.aliya_salt_mire["stage"] = ALIYA_SALT_MIRE_STAGE_COUNT
		cs.aliya_salt_mire["pending_stage"] = -1
		cs.aliya_salt_mire["last_resolved_day"] = cs.campaign_day
		cs.add_chronicle("The Salt-Mire inquiry closed as %s. Its record supports no automatic prisoner identification, transfer verdict, accusation or exoneration." % str(cs.aliya_salt_mire.get("status", "unresolved")))
		return
	cs.aliya_salt_mire["stage"] = stage + 1
	cs.aliya_salt_mire["pending_stage"] = -1
	cs.aliya_salt_mire["last_resolved_day"] = cs.campaign_day
	cs.aliya_salt_mire["next_offer_day"] = cs.campaign_day + ALIYA_SALT_MIRE_INTERVAL_DAYS
	cs.add_chronicle("The Salt-Mire inquiry advanced to stage %d. The next review cannot be offered for six weeks and remains location-gated." % int(cs.aliya_salt_mire.get("stage", 0)))

static func _aliya_salt_mire_parley_reply(character_id: String) -> String:
	match character_id:
		"aliya_jamiyeva":
			return "Aliya keeps one hand beside the sealed papers. \"Do not turn a blank name into permission to invent one. I want the original source, an independent count and a decision that protects the people who may still be living.\" She looks to Eldar. \"I do not need you to decide for me. I need you to remain beside me while I decide.\""
		"eldar_garamov":
			return "Eldar leaves the papers where Aliya placed them. \"I can secure the records and make the existing offices available. I will not make her inquiry mine. If she asks me to stand beside her, I will.\" His affection is plain in the restraint, not in a claim of ownership."
		"mara_venn":
			return "Mara Venn checks the weight column before she answers. \"My tally proves what crossed my scale on the dates I recorded. It does not tell you who sat in a cart, who held the key, or what happened after the ford.\""
	return "The Salt-Mire record remains an attributed, incomplete source. No one here can turn an absent signature into proof."
