extends RefCounted
## BlackStairA — Archived pre-opening Black Stair state/offer/resolver.

const BLACK_STAIR_RIVALRY_FIRST_DAY: int = 60
const BLACK_STAIR_RIVALRY_STAGE_COUNT: int = 12
const BLACK_STAIR_RIVALRY_INTERVAL_DAYS: int = 9
const BLACK_STAIR_RIVALRY_FOLLOWUP_INTERVAL_DAYS: int = 7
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

static func _default_black_stair_rivalry_state() -> Dictionary:
	return {
		"stage": 0, "next_offer_day": BLACK_STAIR_RIVALRY_FIRST_DAY,
		"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
		"choice_history": [], "debt_ledger": [],
		"mentor_disclosed": false, "status": "not_started"
	}

static func _sanitize_black_stair_rivalry_state(cs: Node, raw: Variant) -> Dictionary:
	var state: Dictionary = _default_black_stair_rivalry_state()
	if typeof(raw) != TYPE_DICTIONARY:
		return state
	var source: Dictionary = raw as Dictionary
	var stage: int = clampi(int(source.get("stage", 0)), 0, BLACK_STAIR_RIVALRY_STAGE_COUNT)
	state["stage"] = stage
	state["last_offer_day"] = clampi(int(source.get("last_offer_day", 0)), 0, cs.campaign_day)
	state["last_resolved_day"] = clampi(int(source.get("last_resolved_day", 0)), 0, cs.campaign_day)
	var stored_next_offer_day: int = int(source.get("next_offer_day", BLACK_STAIR_RIVALRY_FIRST_DAY))
	if stage >= BLACK_STAIR_RIVALRY_STAGE_COUNT:
		state["next_offer_day"] = 0
	elif stage == 6 and stored_next_offer_day <= 0:
		# Existing v6 saves that completed the original six stages begin the additive follow-through seven days later.
		state["next_offer_day"] = maxi(BLACK_STAIR_RIVALRY_FIRST_DAY, int(state["last_resolved_day"]) + BLACK_STAIR_RIVALRY_FOLLOWUP_INTERVAL_DAYS)
	else:
		state["next_offer_day"] = maxi(BLACK_STAIR_RIVALRY_FIRST_DAY, stored_next_offer_day)
	var pending: int = int(source.get("pending_stage", -1))
	state["pending_stage"] = pending if pending == stage and stage < BLACK_STAIR_RIVALRY_STAGE_COUNT else -1
	var history: Array = []
	var seen_stages: Dictionary = {}
	var mentor_disclosed: bool = false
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
			if seen_stages.has(event_stage):
				continue
			var stage_choices: Array = BLACK_STAIR_RIVALRY_STAGE_CHOICE_IDS[event_stage] as Array
			if not stage_choices.has(choice_id):
				continue
			seen_stages[event_stage] = true
			history.append({"stage": event_stage, "day": event_day, "choice_id": choice_id})
			if event_stage == 3 and choice_id == "mentor_private_question":
				mentor_disclosed = true
	history.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("stage", 0)) < int(b.get("stage", 0)))
	state["choice_history"] = history.slice(maxi(0, history.size() - BLACK_STAIR_RIVALRY_STAGE_COUNT), history.size())
	var debt_ledger: Array = []
	var raw_ledger: Variant = source.get("debt_ledger", [])
	if typeof(raw_ledger) == TYPE_ARRAY:
		for entry_v: Variant in raw_ledger:
			if typeof(entry_v) != TYPE_DICTIONARY:
				continue
			var entry: Dictionary = entry_v as Dictionary
			var owner: String = str(entry.get("counterparty", "")).strip_edges()
			var obligation: String = str(entry.get("obligation", "")).strip_edges()
			var day: int = int(entry.get("day", 0))
			if owner.is_empty() or obligation.is_empty() or day < 1 or day > cs.campaign_day:
				continue
			debt_ledger.append({
				"day": day,
				"counterparty": owner.substr(0, 72),
				"obligation": obligation.substr(0, 240)
			})
	state["debt_ledger"] = debt_ledger.slice(maxi(0, debt_ledger.size() - BLACK_STAIR_RIVALRY_STAGE_COUNT), debt_ledger.size())
	state["mentor_disclosed"] = mentor_disclosed
	state["status"] = "decision_recorded" if stage >= BLACK_STAIR_RIVALRY_STAGE_COUNT else ("operational_follow_through" if stage >= 6 else ("active" if stage > 0 or int(state["last_offer_day"]) > 0 else "not_started"))
	return state

static func _black_stair_rivalry_choice_at(cs: Node, stage: int) -> String:
	for record_v: Variant in cs.black_stair_rivalry.get("choice_history", []):
		if typeof(record_v) != TYPE_DICTIONARY:
			continue
		var record: Dictionary = record_v as Dictionary
		if int(record.get("stage", -1)) == stage:
			return str(record.get("choice_id", ""))
	return ""

static func offer_black_stair_rivalry_dispatch(cs: Node, force_reoffer: bool = false) -> void:
	var stage: int = int(cs.black_stair_rivalry.get("stage", 0))
	if int(cs.eighth_measure.get("stage", 0)) < cs.EIGHTH_MEASURE_STAGE_COUNT or int(cs.eighth_measure.get("pending_stage", -1)) >= 0:
		return
	if cs.campaign_day < BLACK_STAIR_RIVALRY_FIRST_DAY or cs.campaign_day < int(cs.black_stair_rivalry.get("next_offer_day", BLACK_STAIR_RIVALRY_FIRST_DAY)):
		return
	if stage >= BLACK_STAIR_RIVALRY_STAGE_COUNT:
		return
	if int(cs.halvar_reckoning.get("stage", 0)) < cs.HALVAR_RECKONING_STAGE_COUNT or int(cs.halvar_reckoning.get("pending_stage", -1)) >= 0:
		return
	if int(cs.valedorn_rivalry.get("pending_stage", -1)) >= 0 or int(cs.four_ledgers_state.get("pending_stage", -1)) >= 0:
		return
	if stage >= 6:
		var followup_index: int = stage - 6
		if followup_index < 0 or followup_index >= BLACK_STAIR_RIVALRY_FOLLOWUP_LOCATIONS.size():
			return
		if cs.player_location_id != BLACK_STAIR_RIVALRY_FOLLOWUP_LOCATIONS[followup_index]:
			return
	var pending: int = int(cs.black_stair_rivalry.get("pending_stage", -1))
	if pending >= 0 and pending != stage:
		return
	if not force_reoffer and pending == stage:
		return
	if not force_reoffer and int(cs.black_stair_rivalry.get("last_offer_day", 0)) == cs.campaign_day:
		return
	var dispatch: Dictionary = cs._build_black_stair_rivalry_dispatch(stage)
	if dispatch.is_empty():
		return
	cs.black_stair_rivalry["pending_stage"] = stage
	cs.black_stair_rivalry["last_offer_day"] = cs.campaign_day
	cs.black_stair_rivalry["status"] = "active" if stage < 6 else "operational_follow_through"
	cs.speed = 0
	cs.dispatch_offered.emit(dispatch)
	cs.state_changed.emit()

static func _can_resolve_black_stair_rivalry_choice(cs: Node, choice: Dictionary) -> bool:
	var stage: int = int(choice.get("black_stair_rivalry_stage", -1))
	var choice_id: String = str(choice.get("black_stair_rivalry_choice", ""))
	if stage < 0 or stage >= BLACK_STAIR_RIVALRY_STAGE_COUNT:
		return false
	if stage != int(cs.black_stair_rivalry.get("stage", 0)) or stage != int(cs.black_stair_rivalry.get("pending_stage", -1)):
		return false
	var stage_choices: Array = BLACK_STAIR_RIVALRY_STAGE_CHOICE_IDS[stage] as Array
	if not stage_choices.has(choice_id):
		return false
	var expected_v: Variant = BLACK_STAIR_RIVALRY_CHOICE_COSTS.get(choice_id, {})
	if typeof(expected_v) != TYPE_DICTIONARY:
		return false
	var expected: Dictionary = expected_v as Dictionary
	var sm_cost: int = int(expected.get("sm", 0))
	var grain_cost: int = int(expected.get("grain", 0))
	if int(choice.get("sm", 0)) != sm_cost or int(choice.get("grain", 0)) != grain_cost:
		return false
	if int(choice.get("required_sm", 0)) != maxi(0, -sm_cost) or int(choice.get("required_grain", 0)) != maxi(0, -grain_cost):
		return false
	if cs.treasury_sm < maxi(0, -sm_cost) or cs.winter_grain_t < maxi(0, -grain_cost):
		return false
	# The exact authored payload is authoritative; client-supplied ledger text cannot forge obligations.
	var dispatch: Dictionary = cs._build_black_stair_rivalry_dispatch(stage)
	for option_v: Variant in dispatch.get("choices", []) as Array:
		if typeof(option_v) != TYPE_DICTIONARY:
			continue
		var authored: Dictionary = option_v as Dictionary
		if authored.size() != choice.size():
			continue
		var exact_match: bool = true
		for key_v: Variant in authored.keys():
			var key: String = str(key_v)
			if not choice.has(key) or choice[key] != authored[key]:
				exact_match = false
				break
		if exact_match:
			return true
	return false

static func _resolve_black_stair_rivalry_choice(cs: Node, choice: Dictionary) -> void:
	var stage: int = int(choice.get("black_stair_rivalry_stage", -1))
	var choice_id: String = str(choice.get("black_stair_rivalry_choice", ""))
	var history: Array = cs.black_stair_rivalry.get("choice_history", []) as Array
	history.append({"stage": stage, "day": cs.campaign_day, "choice_id": choice_id})
	cs.black_stair_rivalry["choice_history"] = history.slice(maxi(0, history.size() - BLACK_STAIR_RIVALRY_STAGE_COUNT), history.size())
	var counterparty: String = str(choice.get("black_stair_rivalry_counterparty", "")).strip_edges()
	var obligation: String = str(choice.get("black_stair_rivalry_ledger", "")).strip_edges()
	if not counterparty.is_empty() and not obligation.is_empty():
		var ledger: Array = cs.black_stair_rivalry.get("debt_ledger", []) as Array
		ledger.append({"day": cs.campaign_day, "counterparty": counterparty, "obligation": obligation})
		cs.black_stair_rivalry["debt_ledger"] = ledger.slice(maxi(0, ledger.size() - BLACK_STAIR_RIVALRY_STAGE_COUNT), ledger.size())
		cs.add_chronicle("Black Stair obligation ledger · %s: %s" % [counterparty, obligation])
	if choice_id == "mentor_private_question":
		cs.black_stair_rivalry["mentor_disclosed"] = true
	cs.black_stair_rivalry["stage"] = stage + 1
	cs.black_stair_rivalry["pending_stage"] = -1
	cs.black_stair_rivalry["last_resolved_day"] = cs.campaign_day
	if stage < BLACK_STAIR_RIVALRY_STAGE_COUNT - 1:
		var interval_days: int = BLACK_STAIR_RIVALRY_INTERVAL_DAYS if stage < 5 else BLACK_STAIR_RIVALRY_FOLLOWUP_INTERVAL_DAYS
		cs.black_stair_rivalry["next_offer_day"] = cs.campaign_day + interval_days
		cs.black_stair_rivalry["status"] = "active" if stage < 5 else "operational_follow_through"
	else:
		cs.black_stair_rivalry["next_offer_day"] = 0
		cs.black_stair_rivalry["status"] = "decision_recorded"
