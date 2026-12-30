extends RefCounted
## TenCharRuntime — Ten Witnesses state sanitizer, dispatcher, validator & resolver.

static func _default_ten_character_story_state(cs: Node) -> Dictionary:
	var arcs: Dictionary = {}
	for arc_id: String in cs._ten_character_story_arc_ids():
		arcs[arc_id] = {
			"stage": 0, "next_offer_day": cs._ten_character_story_first_day(arc_id),
			"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
			"opening_choice": "", "middle_choice": "", "final_choice": "",
			"status": "not_started", "choice_history": [], "obligation_ledger": []
		}
	return {"arcs": arcs}

static func _sanitize_ten_character_story_state(cs: Node, raw: Variant) -> Dictionary:
	var fresh: Dictionary = _default_ten_character_story_state(cs)
	var arcs: Dictionary = fresh.get("arcs", {}) as Dictionary
	if typeof(raw) != TYPE_DICTIONARY or typeof((raw as Dictionary).get("arcs", null)) != TYPE_DICTIONARY:
		for arc_id: String in cs._ten_character_story_arc_ids():
			if cs.campaign_day >= cs._ten_character_story_first_day(arc_id):
				var legacy: Dictionary = arcs[arc_id] as Dictionary
				legacy["stage"] = 3
				legacy["next_offer_day"] = 0
				legacy["status"] = "legacy_migrated_not_retroactive"
				arcs[arc_id] = legacy
		return {"arcs": arcs}

	var source_arcs: Dictionary = (raw as Dictionary).get("arcs", {}) as Dictionary
	for arc_id: String in cs._ten_character_story_arc_ids():
		var base: Dictionary = arcs[arc_id] as Dictionary
		var source_v: Variant = source_arcs.get(arc_id, null)
		if typeof(source_v) != TYPE_DICTIONARY:
			if cs.campaign_day >= cs._ten_character_story_first_day(arc_id):
				base["stage"] = 3
				base["next_offer_day"] = 0
				base["status"] = "legacy_migrated_not_retroactive"
			arcs[arc_id] = base
			continue
		var saved: Dictionary = source_v as Dictionary
		var raw_history: Variant = saved.get("choice_history", [])
		var valid_history: Array = []
		var last_history_day: int = 0
		if typeof(raw_history) == TYPE_ARRAY:
			for index: int in range(mini((raw_history as Array).size(), 3)):
				var record_v: Variant = (raw_history as Array)[index]
				if typeof(record_v) != TYPE_DICTIONARY:
					break
				var record: Dictionary = record_v as Dictionary
				var record_stage: int = int(record.get("stage", -1))
				var record_day: int = int(record.get("day", 0))
				var choice_id: String = str(record.get("choice_id", ""))
				if record_stage != index or record_day < cs._ten_character_story_first_day(arc_id) + index * 4 or record_day < last_history_day + 4 or record_day > cs.campaign_day:
					break
				var data: Dictionary = cs._ten_character_story_stage_data(arc_id, index)
				var valid_choice: bool = false
				for candidate_v: Variant in data.get("choices", []) as Array:
					if str((candidate_v as Dictionary).get("ten_character_story_choice_id", "")) == choice_id:
						valid_choice = true
						break
				if not valid_choice:
					break
				valid_history.append({"stage": index, "day": record_day, "choice_id": choice_id})
				last_history_day = record_day
		var stage: int = valid_history.size()
		base["stage"] = stage
		base["choice_history"] = valid_history
		var saved_pending: int = int(saved.get("pending_stage", -1))
		base["pending_stage"] = saved_pending if saved_pending == stage and stage < 3 else -1
		base["last_offer_day"] = clampi(int(saved.get("last_offer_day", 0)), 0, cs.campaign_day)
		base["last_resolved_day"] = int(valid_history[-1].get("day", 0)) if not valid_history.is_empty() else 0
		base["next_offer_day"] = maxi(cs._ten_character_story_first_day(arc_id) + stage * 4, int(saved.get("next_offer_day", cs._ten_character_story_first_day(arc_id))))
		base["opening_choice"] = str(valid_history[0].get("choice_id", "")) if stage > 0 else ""
		base["middle_choice"] = str(valid_history[1].get("choice_id", "")) if stage > 1 else ""
		base["final_choice"] = str(valid_history[2].get("choice_id", "")) if stage > 2 else ""
		base["status"] = "complete" if stage >= 3 else ("active" if stage > 0 else "not_started")
		var obligations: Array = []
		for record_v: Variant in valid_history:
			var record: Dictionary = record_v as Dictionary
			var record_stage: int = int(record.get("stage", -1))
			var data: Dictionary = cs._ten_character_story_stage_data(arc_id, record_stage)
			for candidate_v: Variant in data.get("choices", []) as Array:
				var candidate: Dictionary = candidate_v as Dictionary
				if str(candidate.get("ten_character_story_choice_id", "")) == str(record.get("choice_id", "")):
					obligations.append({
						"stage": record_stage, "day": int(record.get("day", 0)),
						"holder": str(candidate.get("ten_character_story_counterparty", "")),
						"entry": str(candidate.get("ten_character_story_obligation", ""))
					})
					break
		base["obligation_ledger"] = obligations
		arcs[arc_id] = base
	return {"arcs": arcs}

static func _has_pending_ten_character_story(cs: Node) -> bool:
	var arcs: Dictionary = cs.ten_character_story_state.get("arcs", {}) as Dictionary
	for arc_id: String in cs._ten_character_story_arc_ids():
		var arc_state: Dictionary = arcs.get(arc_id, {}) as Dictionary
		if int(arc_state.get("pending_stage", -1)) >= 0:
			return true
	return false

static func _ten_character_story_other_dispatch_pending(cs: Node) -> bool:
	return (
		int(cs.halvar_reckoning.get("pending_stage", -1)) >= 0
		or int(cs.eighth_measure.get("pending_stage", -1)) >= 0
		or int(cs.valedorn_rivalry.get("pending_stage", -1)) >= 0
		or int(cs.four_ledgers_state.get("pending_stage", -1)) >= 0
		or int(cs.black_stair_rivalry.get("pending_stage", -1)) >= 0
		or int(cs.sanctuary_cold_war.get("pending_stage", -1)) >= 0
		or int(cs.weir_ford_state.get("pending_stage", -1)) >= 0
		or int(cs.three_seal_crisis.get("pending_stage", -1)) >= 0
		or int(cs.silver_thaw_state.get("pending_stage", -1)) >= 0
		or int(cs.six_character_cycle.get("pending_stage", -1)) >= 0
		or int(cs.winter_broken_measures.get("pending_stage", -1)) >= 0
		or int(cs.five_accounts_state.get("pending_stage", -1)) >= 0
		or int(cs.aliya_salt_mire.get("pending_stage", -1)) >= 0
	)

static func _ten_character_story_prior_decision_context(cs: Node, arc_id: String, stage: int) -> String:
	if stage <= 0:
		return ""
	var arc_state: Dictionary = (cs.ten_character_story_state.get("arcs", {}) as Dictionary).get(arc_id, {}) as Dictionary
	var history: Array = arc_state.get("choice_history", []) as Array
	var lines: PackedStringArray = []
	for record_v: Variant in history:
		if typeof(record_v) != TYPE_DICTIONARY:
			continue
		var record: Dictionary = record_v as Dictionary
		var prior_stage: int = int(record.get("stage", -1))
		if prior_stage < 0 or prior_stage >= stage:
			continue
		var prior_data: Dictionary = cs._ten_character_story_stage_data(arc_id, prior_stage)
		for choice_v: Variant in prior_data.get("choices", []) as Array:
			var prior_choice: Dictionary = choice_v as Dictionary
			if str(prior_choice.get("ten_character_story_choice_id", "")) != str(record.get("choice_id", "")):
				continue
			lines.append("Stage %d — %s [%s]. Record: %s. Named holder: %s. Fulfilment remains unclaimed until separately evidenced." % [
				prior_stage + 1,
				str(prior_choice.get("label", "")),
				str(record.get("choice_id", "")),
				str(prior_choice.get("note", "")),
				str(prior_choice.get("ten_character_story_counterparty", ""))
			])
			break
	if lines.is_empty():
		return ""
	return "CONTINUITY FROM YOUR EARLIER DECISIONS\n" + "\n".join(lines)

static func _build_ten_character_story_dispatch(cs: Node, arc_id: String, stage: int) -> Dictionary:
	var data: Dictionary = cs._ten_character_story_stage_data(arc_id, stage)
	if data.is_empty():
		return {}
	var choices: Array = []
	for choice_v: Variant in data.get("choices", []) as Array:
		var choice: Dictionary = (choice_v as Dictionary).duplicate(true)
		if cs.treasury_sm < absi(int(choice.get("sm", 0))):
			continue
		choice["ten_character_story_arc"] = arc_id
		choice["ten_character_story_stage"] = stage
		choices.append(choice)
	if choices.is_empty():
		return {}
	return {
		"id": "ten_character_story_%s_%02d" % [arc_id, stage],
		"title": str(data.get("title", "TEN CHARACTER STORY")),
		"subtitle": "Campaign Day %d · %s · Player-contingent character decision" % [cs.campaign_day, cs._ten_character_story_location(arc_id, stage)],
		"body": str(data.get("body", "")) + ("\n\n" + _ten_character_story_prior_decision_context(cs, arc_id, stage) if stage > 0 else ""),
		"choices": choices
	}

static func offer_ten_character_story_dispatch(cs: Node) -> void:
	if _has_pending_ten_character_story(cs) or _ten_character_story_other_dispatch_pending(cs):
		return
	var arcs: Dictionary = cs.ten_character_story_state.get("arcs", {}) as Dictionary
	for arc_id: String in cs._ten_character_story_arc_ids():
		var arc_state: Dictionary = arcs.get(arc_id, {}) as Dictionary
		var stage: int = int(arc_state.get("stage", 0))
		if stage >= 3 or cs.campaign_day < int(arc_state.get("next_offer_day", cs._ten_character_story_first_day(arc_id))):
			continue
		if cs.player_location_id != cs._ten_character_story_location(arc_id, stage):
			continue
		if not cs._ten_character_story_prerequisite_met(arc_id):
			continue
		if int(arc_state.get("pending_stage", -1)) >= 0 or int(arc_state.get("last_offer_day", 0)) == cs.campaign_day:
			continue
		var dispatch: Dictionary = _build_ten_character_story_dispatch(cs, arc_id, stage)
		if dispatch.is_empty():
			continue
		arc_state["pending_stage"] = stage
		arc_state["last_offer_day"] = cs.campaign_day
		arcs[arc_id] = arc_state
		cs.ten_character_story_state["arcs"] = arcs
		cs.speed = 0
		cs.dispatch_offered.emit(dispatch)
		return

static func _can_resolve_ten_character_story_choice(cs: Node, choice: Dictionary) -> bool:
	var arc_id: String = str(choice.get("ten_character_story_arc", ""))
	if not cs._ten_character_story_arc_ids().has(arc_id):
		return false
	var stage: int = int(choice.get("ten_character_story_stage", -1))
	if stage < 0 or stage >= 3 or not cs._ten_character_story_prerequisite_met(arc_id):
		return false
	var arcs: Dictionary = cs.ten_character_story_state.get("arcs", {}) as Dictionary
	var arc_state: Dictionary = arcs.get(arc_id, {}) as Dictionary
	if stage != int(arc_state.get("stage", 0)) or stage != int(arc_state.get("pending_stage", -1)):
		return false
	var data: Dictionary = cs._ten_character_story_stage_data(arc_id, stage)
	var expected: Dictionary = {}
	var choice_id: String = str(choice.get("ten_character_story_choice_id", ""))
	for candidate_v: Variant in data.get("choices", []) as Array:
		var candidate: Dictionary = candidate_v as Dictionary
		if str(candidate.get("ten_character_story_choice_id", "")) == choice_id:
			expected = candidate
			break
	if expected.is_empty():
		return false
	var allowed_keys: Array[String] = [
		"label", "sm", "required_sm", "ten_character_story_choice_id",
		"ten_character_story_counterparty", "ten_character_story_obligation", "note",
		"ten_character_story_arc", "ten_character_story_stage"
	]
	for key_v: Variant in choice.keys():
		if not allowed_keys.has(str(key_v)):
			return false
	if choice.size() != allowed_keys.size():
		return false
	for key: String in ["label", "sm", "required_sm", "ten_character_story_choice_id", "ten_character_story_counterparty", "ten_character_story_obligation", "note"]:
		if choice.get(key, null) != expected.get(key, null):
			return false
	return (
		int(choice.get("required_sm", -1)) == absi(int(expected.get("sm", 0)))
		and int(choice.get("sm", 0)) == int(expected.get("sm", 0))
		and cs.treasury_sm >= absi(int(expected.get("sm", 0)))
	)

static func _resolve_ten_character_story_choice(cs: Node, choice: Dictionary) -> void:
	var arc_id: String = str(choice.get("ten_character_story_arc", ""))
	var stage: int = int(choice.get("ten_character_story_stage", -1))
	var choice_id: String = str(choice.get("ten_character_story_choice_id", ""))
	if stage < 0 or stage >= 3:
		return
	var arcs: Dictionary = cs.ten_character_story_state.get("arcs", {}) as Dictionary
	var arc_state: Dictionary = arcs.get(arc_id, {}) as Dictionary
	var history: Array = arc_state.get("choice_history", []) as Array
	history.append({"stage": stage, "day": cs.campaign_day, "choice_id": choice_id})
	arc_state["choice_history"] = history
	var obligations: Array = arc_state.get("obligation_ledger", []) as Array
	obligations.append({
		"stage": stage, "day": cs.campaign_day,
		"holder": str(choice.get("ten_character_story_counterparty", "")),
		"entry": str(choice.get("ten_character_story_obligation", ""))
	})
	arc_state["obligation_ledger"] = obligations
	if stage == 0:
		arc_state["opening_choice"] = choice_id
	elif stage == 1:
		arc_state["middle_choice"] = choice_id
	else:
		arc_state["final_choice"] = choice_id
	arc_state["stage"] = stage + 1
	arc_state["pending_stage"] = -1
	arc_state["last_resolved_day"] = cs.campaign_day
	arc_state["next_offer_day"] = cs.campaign_day + 4 if stage < 2 else 0
	arc_state["status"] = "complete" if stage == 2 else "active"
	arcs[arc_id] = arc_state
	cs.ten_character_story_state["arcs"] = arcs
	cs.add_chronicle("Ten Witnesses · %s · Stage %d: %s. Holder: %s. Obligation: %s" % [
		arc_id.replace("_", " ").capitalize(), stage + 1, choice_id,
		str(choice.get("ten_character_story_counterparty", "")),
		str(choice.get("ten_character_story_obligation", ""))
	])
