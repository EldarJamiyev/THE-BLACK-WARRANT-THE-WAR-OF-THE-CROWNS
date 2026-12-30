extends RefCounted
## WeirFord — Archived pre-opening water-record story module.

const WEIR_FORD_FIRST_DAY: int = 108
const WEIR_FORD_STAGE_COUNT: int = 3
const WEIR_FORD_STAGE_INTERVAL_DAYS: int = 4
const WEIR_FORD_STAGE_DAYS: Array = [108, 112, 116]
const WEIR_FORD_STAGE_LOCATIONS: Array = ["tiravel", "ordu_tengir", "blackthorne_keep"]
const WEIR_FORD_STAGE_CHOICE_IDS: Array = [
	["river_paired_gauge_audit", "river_timed_release_trial", "river_preserve_schedule"],
	["ford_witnessed_turn_roll", "ford_hear_remount_keepers", "ford_request_original_rolls"],
	["final_transmit_paired_record", "final_request_seasonal_hearing", "final_file_jurisdictional_reservation"]
]

static func _default_weir_ford_state() -> Dictionary:
	return {
		"stage": 0, "next_offer_day": WEIR_FORD_FIRST_DAY,
		"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
		"opening_choice": "", "ford_choice": "", "final_choice": "",
		"river_evidence": 0, "ford_evidence": 0, "evidence_quality": 0,
		"status": "not_started", "choice_history": [], "obligation_ledger": []
	}

static func _sanitize_weir_ford_state(cs: Node, raw: Variant) -> Dictionary:
	var state: Dictionary = _default_weir_ford_state()
	if typeof(raw) != TYPE_DICTIONARY:
		# Old v6 campaigns already beyond the opening day are not interrupted by a new story.
		if cs.campaign_day >= WEIR_FORD_FIRST_DAY:
			state["stage"] = WEIR_FORD_STAGE_COUNT
			state["next_offer_day"] = 0
			state["status"] = "legacy_migrated_not_retroactive"
		return state

	var source: Dictionary = raw as Dictionary
	var stage: int = clampi(int(source.get("stage", 0)), 0, WEIR_FORD_STAGE_COUNT)
	state["stage"] = stage
	state["last_offer_day"] = clampi(int(source.get("last_offer_day", 0)), 0, cs.campaign_day)
	state["last_resolved_day"] = clampi(int(source.get("last_resolved_day", 0)), 0, cs.campaign_day)
	var saved_pending: int = int(source.get("pending_stage", -1))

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
			if event_stage < 0 or event_stage >= stage or event_stage >= WEIR_FORD_STAGE_COUNT:
				continue
			if event_stage != history.size() or seen_stages.has(event_stage) or event_day < int(WEIR_FORD_STAGE_DAYS[event_stage]) or event_day > cs.campaign_day:
				continue
			var allowed_choices: Array = WEIR_FORD_STAGE_CHOICE_IDS[event_stage] as Array
			if not allowed_choices.has(choice_id):
				continue
			seen_stages[event_stage] = true
			history.append({"stage": event_stage, "day": event_day, "choice_id": choice_id})
	history.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("stage", 0)) < int(b.get("stage", 0)))
	stage = mini(stage, history.size())
	state["stage"] = stage
	state["pending_stage"] = saved_pending if saved_pending == stage and stage < WEIR_FORD_STAGE_COUNT else -1
	state["next_offer_day"] = maxi(int(WEIR_FORD_STAGE_DAYS[stage]), int(source.get("next_offer_day", WEIR_FORD_FIRST_DAY))) if stage < WEIR_FORD_STAGE_COUNT else 0
	state["choice_history"] = history.slice(maxi(0, history.size() - WEIR_FORD_STAGE_COUNT), history.size())

	var opening_choice: String = ""
	var ford_choice: String = ""
	var final_choice: String = ""
	var river_evidence: int = 0
	var ford_evidence: int = 0
	for record_v: Variant in history:
		var record: Dictionary = record_v as Dictionary
		var event_stage: int = int(record.get("stage", -1))
		var choice_id: String = str(record.get("choice_id", ""))
		if event_stage == 0:
			opening_choice = choice_id
			match choice_id:
				"river_paired_gauge_audit":
					river_evidence = 2
				"river_timed_release_trial":
					river_evidence = 1
		elif event_stage == 1:
			ford_choice = choice_id
			match choice_id:
				"ford_witnessed_turn_roll":
					ford_evidence = 2
				"ford_hear_remount_keepers":
					ford_evidence = 1
		elif event_stage == 2:
			final_choice = choice_id
	state["opening_choice"] = opening_choice
	state["ford_choice"] = ford_choice
	state["final_choice"] = final_choice
	state["river_evidence"] = river_evidence
	state["ford_evidence"] = ford_evidence
	state["evidence_quality"] = river_evidence + ford_evidence

	var obligations: Array = []
	var raw_obligations: Variant = source.get("obligation_ledger", [])
	if typeof(raw_obligations) == TYPE_ARRAY:
		for obligation_v: Variant in raw_obligations:
			if typeof(obligation_v) != TYPE_DICTIONARY:
				continue
			var obligation: Dictionary = obligation_v as Dictionary
			var obligation_stage: int = int(obligation.get("stage", -1))
			var holder: String = str(obligation.get("holder", "")).strip_edges()
			var entry: String = str(obligation.get("entry", "")).strip_edges()
			var obligation_day: int = int(obligation.get("day", 0))
			if obligation_stage < 0 or obligation_stage >= stage or obligation_stage >= WEIR_FORD_STAGE_COUNT:
				continue
			if not seen_stages.has(obligation_stage) or obligation_day < int(WEIR_FORD_STAGE_DAYS[obligation_stage]) or obligation_day > cs.campaign_day:
				continue
			if holder.is_empty() or entry.is_empty():
				continue
			obligations.append({"stage": obligation_stage, "day": obligation_day, "holder": holder.substr(0, 72), "entry": entry.substr(0, 240)})
	state["obligation_ledger"] = obligations.slice(maxi(0, obligations.size() - WEIR_FORD_STAGE_COUNT), obligations.size())

	state["last_resolved_day"] = int(history[-1].get("day", 0)) if not history.is_empty() else 0
	if stage == 0:
		state["status"] = "not_started"
	elif stage < WEIR_FORD_STAGE_COUNT:
		state["status"] = "active"
	else:
		match final_choice:
			"final_transmit_paired_record":
				state["status"] = "evidence_transmitted"
			"final_request_seasonal_hearing":
				state["status"] = "seasonal_hearing_requested"
			"final_file_jurisdictional_reservation":
				state["status"] = "jurisdiction_reserved"
	return state

static func offer_weir_ford_dispatch(cs: Node, force_reoffer: bool = false) -> void:
	var stage: int = int(cs.weir_ford_state.get("stage", 0))
	if stage >= WEIR_FORD_STAGE_COUNT:
		return
	if cs.campaign_day < int(cs.weir_ford_state.get("next_offer_day", WEIR_FORD_FIRST_DAY)):
		return
	if cs.player_location_id != str(WEIR_FORD_STAGE_LOCATIONS[stage]):
		return
	# The chain follows the Day 82/88/95 manifest sequence and does not stack with a pending sovereign dispatch.
	if int(cs.eighth_measure.get("stage", 0)) < cs.EIGHTH_MEASURE_STAGE_COUNT or int(cs.four_ledgers_state.get("stage", 0)) < cs.FOUR_LEDGERS_STAGE_COUNT:
		return
	if int(cs.eighth_measure.get("pending_stage", -1)) >= 0 or int(cs.four_ledgers_state.get("pending_stage", -1)) >= 0:
		return
	if int(cs.halvar_reckoning.get("pending_stage", -1)) >= 0 or int(cs.valedorn_rivalry.get("pending_stage", -1)) >= 0:
		return
	if int(cs.black_stair_rivalry.get("pending_stage", -1)) >= 0:
		return
	if int(cs.sanctuary_cold_war.get("pending_stage", -1)) >= 0:
		return
	var pending: int = int(cs.weir_ford_state.get("pending_stage", -1))
	if (pending >= 0 and (not force_reoffer or pending != stage)) or (not force_reoffer and int(cs.weir_ford_state.get("last_offer_day", 0)) == cs.campaign_day):
		return
	var dispatch: Dictionary = _build_weir_ford_dispatch(cs, stage)
	if dispatch.is_empty():
		return
	cs.weir_ford_state["pending_stage"] = stage
	cs.weir_ford_state["last_offer_day"] = cs.campaign_day
	cs.speed = 0
	cs.dispatch_offered.emit(dispatch)

static func _build_weir_ford_dispatch(cs: Node, stage: int) -> Dictionary:
	var choices: Array = []
	var title: String = ""
	var subtitle: String = ""
	var body: String = ""
	match stage:
		0:
			title = "THE WEIR AND THE FORD · THE GAUGE DOES NOT KEEP A PROMISE"
			subtitle = "Campaign Day %d · Tiravel · Crown Sluice-Gates and river records" % cs.campaign_day
			body = "Jorin Vass places two gauge readings beside a barge-draft copy and the Crown Sluice-Gates release book. The marks were taken at different bends and hours; the copy does not name its witness. Talia Ordel can set Ordel's sluice policy, but she cannot make an upstream release harmless to the downstream ferry landing or field channel. Hesper Vane's established lock-house observations remain technical evidence, not sovereign authority. The Day 107 Steppe demand names Eastwind Spring, Greyglass Well, Tumar's Ford and Saran's Cistern. Those are separate Steppe water sites, not part of the Ordel River or fed by these sluices. The comparison is about proof and jurisdiction, not one connected watershed. A river reading is not a cargo receipt; a requested release is not water already received."
			if cs.treasury_sm >= 24:
				choices.append({
					"label": "Commission a Paired Gauge, Sluice-Log and Downstream Witness Audit (−24 SM)",
					"sm": -24, "required_sm": 24, "weir_ford_stage": 0, "weir_ford_choice_id": "river_paired_gauge_audit",
					"weir_ford_counterparty": "Jorin Vass and the Tiravel gauge office",
					"weir_ford_obligation": "Preserve dated readings, gate entries and a named downstream witness; the audit creates no water entitlement.",
					"note": "The Weir and the Ford · Tiravel: funded a paired gauge, sluice-log and downstream witness audit (−24 SM). The record measures the Ordel river only; it grants no Steppe water right."
				})
			if cs.treasury_sm >= 18:
				choices.append({
					"label": "Authorize One Timed, Reversible Sluice Test (−18 SM)",
					"sm": -18, "required_sm": 18, "weir_ford_stage": 0, "weir_ford_choice_id": "river_timed_release_trial",
					"weir_ford_counterparty": "Talia Ordel and the Crown Sluice-Gates keepers",
					"weir_ford_obligation": "Record one limited release against the existing gate schedule and downstream reading; no permanent allocation or new route is created.",
					"note": "The Weir and the Ford · Tiravel: authorised one timed, reversible sluice test (−18 SM). It records a limited interval and does not grant a permanent allocation."
				})
			choices.append({
				"label": "Preserve the Existing Gate Schedule; Request Original Readings (No Cost)",
				"sm": 0, "required_sm": 0, "weir_ford_stage": 0, "weir_ford_choice_id": "river_preserve_schedule",
				"weir_ford_counterparty": "the Tiravel sluice office",
				"weir_ford_obligation": "Keep the current release schedule while the original staff readings and witness notes are obtained; no finding is entered.",
				"note": "The Weir and the Ford · Tiravel: the existing gate schedule was preserved while original readings were requested. No new water release or allocation was presumed."
			})
		1:
			title = "THE WEIR AND THE FORD · THE QUEUE AT TUMAR'S FORD"
			subtitle = "Campaign Day %d · Ordu-Tengir · Seasonal trough and remount records" % cs.campaign_day
			var river_line: String = "No additional Ordel gauge evidence was commissioned; the original readings remain unverified."
			match str(cs.weir_ford_state.get("opening_choice", "")):
				"river_paired_gauge_audit":
					river_line = "The paired Ordel audit was funded; dated gauge and sluice records can be compared with the named downstream witness, but they do not describe Steppe water."
				"river_timed_release_trial":
					river_line = "One reversible Ordel sluice test was authorised; it records a single interval and does not establish a permanent share."
				"river_preserve_schedule":
					river_line = "Tiravel preserved its schedule and requested originals; no fresh flow result is available."
			body = "%s At Ordu-Tengir, Saran Temur has brought the seasonal return to the assembly, while Tumar Bek refuses to certify the Day 107 demand as a lawful shared-use compact. At Tumar's Ford the queue is visible; at Saran's Cistern the water line has fallen below the old chalk mark. Neither fact tells the assembly how many animals actually drank, which camps arrived first, or how many remounts were fit. Arslan Temur may set a provisional policy, but an absent clan's silence is not consent. A written headcount is not a witnessed turn, and a remount on a roll is not a serviceable horse. Khasar Tegin, the forward commander, has inspected the second saddle and refuses to treat a mount as ready merely because its name appears on the return; gait, tack, rest and observed condition remain separate facts. His individual follow-up begins only after this water-and-remount evidence chain closes. The Steppe sites remain separate from Tiravel's river system." % river_line
			if cs.treasury_sm >= 20:
				choices.append({
					"label": "Fund a Witnessed Trough-Turn and Remount-Fitness Roll (−20 SM)",
					"sm": -20, "required_sm": 20, "weir_ford_stage": 1, "weir_ford_choice_id": "ford_witnessed_turn_roll",
					"weir_ford_counterparty": "Saran Temur, Tumar Bek and the appointed well keepers",
					"weir_ford_obligation": "Record actual arrivals, observed trough turns and inspected remount fitness; the roll grants no priority and proves no clan-wide consent.",
					"note": "The Weir and the Ford · Ordu-Tengir: funded a witnessed trough-turn and remount-fitness roll (−20 SM). It records actual use without granting priority or a permanent clan compact."
				})
			if cs.treasury_sm >= 10:
				choices.append({
					"label": "Hear Smaller Clans and Remount Keepers Separately (−10 SM)",
					"sm": -10, "required_sm": 10, "weir_ford_stage": 1, "weir_ford_choice_id": "ford_hear_remount_keepers",
					"weir_ford_counterparty": "smaller Steppe clans and the remount keepers",
					"weir_ford_obligation": "Preserve separate testimony and mark unobserved queues as unknown; no individual witness speaks for every clan.",
					"note": "The Weir and the Ford · Ordu-Tengir: smaller clans and remount keepers were heard separately (−10 SM). Their accounts remain attributed testimony, not a permanent allocation."
				})
			choices.append({
				"label": "Require the Original Seasonal Rolls Before Certifying Any Share (No Cost)",
				"sm": 0, "required_sm": 0, "weir_ford_stage": 1, "weir_ford_choice_id": "ford_request_original_rolls",
				"weir_ford_counterparty": "the Ordu-Tengir seasonal assembly",
				"weir_ford_obligation": "Keep the provisional queue unchanged and request each original seasonal roll; an absent signature is not treated as assent or refusal.",
				"note": "The Weir and the Ford · Ordu-Tengir: original seasonal rolls were requested before certifying a share. No clan consent or priority was inferred."
			})
		2:
			title = "THE WEIR AND THE FORD · TWO BANKS, TWO JURISDICTIONS"
			subtitle = "Campaign Day %d · Blackthorne Keep · The Northern Pastures correspondence" % cs.campaign_day
			var evidence_quality: int = int(cs.weir_ford_state.get("evidence_quality", 0))
			var evidence_line: String = "The surviving record is thin: original readings and seasonal turns remain unverified."
			if evidence_quality >= 4:
				evidence_line = "Both sides of the comparison now have attributed observations: the Ordel gauge audit and the Steppe witnessed trough-turn roll. Their records are strong enough to be compared, not merged."
			elif evidence_quality >= 2:
				evidence_line = "One side of the comparison has a stronger attributed record than the other. The missing side remains an explicit gap, not a fact to be supplied by inference."
			elif evidence_quality == 1:
				evidence_line = "Only a limited timed test or partial testimony is on file; it cannot support a permanent allocation or a legal finding."
			body = "The Day 107 demand from Great Khan Arslan Temur remains the formal cause recorded for the War of the Northern Pastures. Its pasture claims and its requests concerning Eastwind Spring, Greyglass Well, Tumar's Ford and Saran's Cistern are not the same legal question. The Day 114 field engagement, if reached in the living campaign, is resolved by the existing war and battle systems; this dispatch assumes no victory, defeat, occupation or casualty result. %s Talia's sluice authority cannot decide a Steppe well queue, and an Ordu-Tengir return cannot set the Crown Sluice-Gates release schedule. Eldar can preserve evidence and state the Domain's position; he cannot grant another sovereign's water or pasture rights by decree. Choose how the two separately held records should be carried forward. No option changes the war declaration, troops, border, treaty, ownership or water allocation." % evidence_line
			choices = [
				{
					"label": "Transmit Both Records as Non-Binding Comparative Evidence",
					"sm": 0, "required_sm": 0, "weir_ford_stage": 2, "weir_ford_choice_id": "final_transmit_paired_record",
					"weir_ford_counterparty": "Tiravel and Ordu-Tengir record offices",
					"weir_ford_obligation": "Transmit attributed copies for comparison while each office retains its own original, jurisdiction and authority; no share or title is granted.",
					"note": "The Weir and the Ford · Blackthorne: paired records were transmitted as non-binding evidence. The Ordel and Steppe water systems remain separate; no treaty, water share or war outcome changed."
				},
				{
					"label": "Request a Seasonal Hearing Through Existing Sovereign Channels",
					"sm": 0, "required_sm": 0, "weir_ford_stage": 2, "weir_ford_choice_id": "final_request_seasonal_hearing",
					"weir_ford_counterparty": "the Ordel and Eastern Steppe sovereign offices",
					"weir_ford_obligation": "Request a future seasonal hearing with separately represented interests; the request grants no passage, access, water share or treaty status.",
					"note": "The Weir and the Ford · Blackthorne: a seasonal hearing was requested through existing sovereign channels. Consent, attendance and any later agreement remain open."
				},
				{
					"label": "File a Jurisdictional Reservation; Keep Water and Pasture Claims Separate",
					"sm": 0, "required_sm": 0, "weir_ford_stage": 2, "weir_ford_choice_id": "final_file_jurisdictional_reservation",
					"weir_ford_counterparty": "the competent sovereign and Compact offices",
					"weir_ford_obligation": "Preserve the distinction between observed use, seasonal custom, pasture ownership and legal water rights; refer any title dispute to its competent process.",
					"note": "The Weir and the Ford · Blackthorne: a jurisdictional reservation was filed. Measurement, custom, pasture title and legal water rights remain separate questions."
				}
			]
	return {"id": "weir_ford_%02d" % stage, "title": title, "subtitle": subtitle, "body": body, "choices": choices}

static func _can_resolve_weir_ford_choice(cs: Node, choice: Dictionary) -> bool:
	var stage: int = int(choice.get("weir_ford_stage", -1))
	if stage < 0 or stage >= WEIR_FORD_STAGE_COUNT:
		return false
	if stage != int(cs.weir_ford_state.get("stage", 0)) or stage != int(cs.weir_ford_state.get("pending_stage", -1)):
		return false
	var choice_id: String = str(choice.get("weir_ford_choice_id", ""))
	var allowed_choices: Array = WEIR_FORD_STAGE_CHOICE_IDS[stage] as Array
	if not allowed_choices.has(choice_id):
		return false
	var expected_cost: int = 0
	match choice_id:
		"river_paired_gauge_audit": expected_cost = 24
		"river_timed_release_trial": expected_cost = 18
		"ford_witnessed_turn_roll": expected_cost = 20
		"ford_hear_remount_keepers": expected_cost = 10
	if int(choice.get("required_sm", -1)) != expected_cost or int(choice.get("sm", 0)) != -expected_cost:
		return false
	if cs.treasury_sm < expected_cost:
		return false
	if choice.has("grain") or choice.has("elector") or choice.has("trust_character") or choice.has("trust_delta"):
		return false
	for forbidden: String in [
		"stratum", "readiness_delta", "cassian_evidence", "halvar_stage",
		"valedorn_rivalry_stage", "four_ledgers_stage", "black_stair_rivalry_stage",
		"eighth_measure_stage", "sanctuary_cold_war_stage", "rivalry_choice",
		"odran_nhal_choice", "winter_ledger_choice", "winter_ledger_followup_resolved"
	]:
		if choice.has(forbidden):
			return false
	if choice.has("weir_ford_counterparty") != choice.has("weir_ford_obligation"):
		return false
	return true

static func _resolve_weir_ford_choice(cs: Node, choice: Dictionary) -> void:
	var stage: int = int(choice.get("weir_ford_stage", -1))
	var choice_id: String = str(choice.get("weir_ford_choice_id", ""))
	if stage < 0 or stage >= WEIR_FORD_STAGE_COUNT:
		return
	var history: Array = cs.weir_ford_state.get("choice_history", []) as Array
	history.append({"stage": stage, "day": cs.campaign_day, "choice_id": choice_id})
	cs.weir_ford_state["choice_history"] = history.slice(maxi(0, history.size() - WEIR_FORD_STAGE_COUNT), history.size())
	var holder: String = str(choice.get("weir_ford_counterparty", "")).strip_edges()
	var obligation: String = str(choice.get("weir_ford_obligation", "")).strip_edges()
	if stage == 0:
		cs.weir_ford_state["opening_choice"] = choice_id
		match choice_id:
			"river_paired_gauge_audit":
				cs.weir_ford_state["river_evidence"] = 2
			"river_timed_release_trial":
				cs.weir_ford_state["river_evidence"] = 1
			_:
				cs.weir_ford_state["river_evidence"] = 0
		cs.weir_ford_state["status"] = "active"
	elif stage == 1:
		cs.weir_ford_state["ford_choice"] = choice_id
		match choice_id:
			"ford_witnessed_turn_roll":
				cs.weir_ford_state["ford_evidence"] = 2
			"ford_hear_remount_keepers":
				cs.weir_ford_state["ford_evidence"] = 1
			_:
				cs.weir_ford_state["ford_evidence"] = 0
		cs.weir_ford_state["status"] = "active"
	else:
		cs.weir_ford_state["final_choice"] = choice_id
		match choice_id:
			"final_transmit_paired_record":
				cs.weir_ford_state["status"] = "evidence_transmitted"
			"final_request_seasonal_hearing":
				cs.weir_ford_state["status"] = "seasonal_hearing_requested"
			"final_file_jurisdictional_reservation":
				cs.weir_ford_state["status"] = "jurisdiction_reserved"
	cs.weir_ford_state["evidence_quality"] = int(cs.weir_ford_state.get("river_evidence", 0)) + int(cs.weir_ford_state.get("ford_evidence", 0))
	var ledger: Array = cs.weir_ford_state.get("obligation_ledger", []) as Array
	if not holder.is_empty() and not obligation.is_empty():
		ledger.append({"stage": stage, "day": cs.campaign_day, "holder": holder, "entry": obligation})
		cs.weir_ford_state["obligation_ledger"] = ledger.slice(maxi(0, ledger.size() - WEIR_FORD_STAGE_COUNT), ledger.size())
		cs.add_chronicle("Weir and Ford obligation ledger · %s: %s" % [holder, obligation])
	cs.weir_ford_state["stage"] = stage + 1
	cs.weir_ford_state["pending_stage"] = -1
	cs.weir_ford_state["last_resolved_day"] = cs.campaign_day
	cs.weir_ford_state["next_offer_day"] = cs.campaign_day + WEIR_FORD_STAGE_INTERVAL_DAYS if stage < WEIR_FORD_STAGE_COUNT - 1 else 0
	if stage == WEIR_FORD_STAGE_COUNT - 1:
		cs.add_chronicle("The Weir and the Ford: the player recorded a process choice. Ordel and Steppe water systems, sovereign jurisdictions and the Northern Pastures war remain governed by their existing records.")
