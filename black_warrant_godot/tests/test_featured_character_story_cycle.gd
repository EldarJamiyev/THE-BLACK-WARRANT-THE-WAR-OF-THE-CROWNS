extends GutTest
## Regression coverage for the ten-character, thirty-decision story cycle.

const StoryCycle = preload("res://scripts/featured_character_story_cycle.gd")

var _backup: Dictionary = {}

func before_each() -> void:
	_backup = CampaignState.serialize_state()
	_reset_pending_story_arcs()
	CampaignState.featured_character_story_cycle = StoryCycle.default_state()

func after_each() -> void:
	CampaignState.deserialize_state(_backup)

func _reset_pending_story_arcs() -> void:
	for key: String in [
		"halvar_reckoning", "valedorn_rivalry", "four_ledgers_state", "weir_ford_state",
		"black_stair_rivalry", "eighth_measure", "sanctuary_cold_war", "three_seal_crisis",
		"silver_thaw_state", "six_character_cycle", "winter_broken_measures"
	]:
		var value: Dictionary = CampaignState.get(key) as Dictionary
		if not value.is_empty():
			value["pending_stage"] = -1
			CampaignState.set(key, value)

func _choice(dispatch: Dictionary, index: int = 0) -> Dictionary:
	var choices: Array = dispatch.get("choices", []) as Array
	assert_true(index >= 0 and index < choices.size(), "Choice index must exist.")
	return (choices[index] as Dictionary).duplicate(true) if index >= 0 and index < choices.size() else {}

func test_catalog_contains_ten_distinct_three_stage_arcs_and_existing_locations() -> void:
	assert_eq(StoryCycle.ARC_ORDER.size(), 10)
	var seen: Dictionary = {}
	for arc_id: String in StoryCycle.ARC_ORDER:
		assert_false(seen.has(arc_id), "Arc IDs must be unique.")
		seen[arc_id] = true
		var data: Dictionary = StoryCycle.ARC_DATA[arc_id] as Dictionary
		assert_eq((data["choices"] as Array).size(), 3, "%s must have three stages." % arc_id)
		assert_eq((data["locations"] as Array).size(), 3)
		assert_eq((data["stage_days"] as Array).size(), 3)
		for stage: int in range(3):
			assert_eq(((data["choices"] as Array)[stage] as Array).size(), 3, "%s stage %d must offer three options." % [arc_id, stage])
			var location_id: String = str((data["locations"] as Array)[stage])
			assert_true(Vault.settlements_by_id.has(location_id), "%s uses an existing settlement: %s" % [arc_id, location_id])
			for option_v: Variant in ((data["choices"] as Array)[stage] as Array):
				var option: Dictionary = option_v as Dictionary
				assert_false(str(option.get("id", "")).is_empty())
				assert_false(str(option.get("counterparty", "")).is_empty())
				assert_false(str(option.get("obligation", "")).is_empty())
				assert_false(str(option.get("follow_up", "")).is_empty())
				assert_false(option.has("sm") or option.has("grain"), "Stories must not charge shared resources.")

func test_severan_day_41_and_day_48_gates_and_strict_choice_validation() -> void:
	var state: Dictionary = StoryCycle.default_state()
	assert_true(StoryCycle.build_dispatch(state, 40, "frostgate").is_empty())
	assert_true(StoryCycle.build_dispatch(state, 41, "greybridge").is_empty())
	var dispatch: Dictionary = StoryCycle.build_dispatch(state, 41, "frostgate")
	assert_eq(str(dispatch.get("id", "")), "featured_story_severan_korr_00")
	assert_eq((dispatch.get("choices", []) as Array).size(), 3)
	StoryCycle.mark_offered(state, dispatch, 41)
	var option: Dictionary = _choice(dispatch)
	var invalid: Dictionary = option.duplicate(true)
	invalid["trust_character"] = "eldar_garamov"
	assert_false(StoryCycle.can_resolve(invalid, state, 41, "frostgate"))
	invalid = option.duplicate(true)
	invalid["sm"] = -900
	assert_false(StoryCycle.can_resolve(invalid, state, 41, "frostgate"))
	invalid = option.duplicate(true)
	invalid["featured_story_obligation"] = "Forged obligation."
	assert_false(StoryCycle.can_resolve(invalid, state, 41, "frostgate"))
	assert_true(StoryCycle.resolve(state, option, 41, "frostgate"))
	assert_eq(int(StoryCycle.get_arc_state(state, "severan_korr")["stage"]), 1)
	assert_true(StoryCycle.build_dispatch(state, 47, "greybridge").is_empty())
	assert_true(StoryCycle.build_dispatch(state, 48, "frostgate").is_empty())
	dispatch = StoryCycle.build_dispatch(state, 48, "greybridge")
	assert_eq(str(dispatch.get("id", "")), "featured_story_severan_korr_01")
	StoryCycle.mark_offered(state, dispatch, 48)
	assert_true(StoryCycle.resolve(state, _choice(dispatch, 1), 48, "greybridge"))
	assert_eq(int(StoryCycle.get_arc_state(state, "severan_korr")["stage"]), 2)
	assert_true(StoryCycle.build_dispatch(state, 55, "frostgate").is_empty())
	dispatch = StoryCycle.build_dispatch(state, 55, "greybridge")
	assert_eq(str(dispatch.get("id", "")), "featured_story_severan_korr_02")
	StoryCycle.mark_offered(state, dispatch, 55)
	assert_true(StoryCycle.resolve(state, _choice(dispatch, 2), 55, "greybridge"))
	var final_state: Dictionary = StoryCycle.get_arc_state(state, "severan_korr")
	assert_eq(int(final_state["stage"]), 3)
	assert_eq(str(final_state["status"]), "complete")
	assert_eq((final_state["choice_history"] as Array).size(), 3)
	assert_eq((final_state["obligation_ledger"] as Array).size(), 3)

func test_all_thirty_decisions_progress_in_order_and_preserve_branch_follow_up() -> void:
	var state: Dictionary = StoryCycle.default_state()
	var day: int = 41
	for arc_id: String in StoryCycle.ARC_ORDER:
		var data: Dictionary = StoryCycle.ARC_DATA[arc_id] as Dictionary
		for stage: int in range(3):
			var minimum: int = int((data["stage_days"] as Array)[stage])
			day = maxi(day, minimum)
			if stage > 0:
				day = maxi(day, int(StoryCycle.get_arc_state(state, arc_id)["next_offer_day"]))
			var location_id: String = str((data["locations"] as Array)[stage])
			var wrong_location: String = "blackthorne_keep" if location_id != "blackthorne_keep" else "wolfcross"
			if stage == 0:
				assert_true(StoryCycle.build_dispatch(state, day, wrong_location).is_empty())
			var dispatch: Dictionary = StoryCycle.build_dispatch(state, day, location_id)
			assert_false(dispatch.is_empty(), "%s stage %d should be available." % [arc_id, stage])
			StoryCycle.mark_offered(state, dispatch, day)
			var selected: Dictionary = _choice(dispatch, stage % 3)
			assert_true(StoryCycle.resolve(state, selected, day, location_id))
			day += 1
		var completed: Dictionary = StoryCycle.get_arc_state(state, arc_id)
		assert_eq(int(completed["stage"]), 3, "%s must complete three stages." % arc_id)
		assert_eq(str(completed["status"]), "complete")
		assert_eq((completed["choice_history"] as Array).size(), 3)
		assert_eq((completed["obligation_ledger"] as Array).size(), 3)
	assert_true(StoryCycle.active_arc_id(state).is_empty())
	assert_true(StoryCycle.build_dispatch(state, day + 100, "blackthorne_keep").is_empty())

func test_campaign_dispatch_save_migration_and_no_gameplay_resource_side_effects() -> void:
	var day_before: int = CampaignState.campaign_day
	var location_before: String = CampaignState.player_location_id
	var treasury_before: int = CampaignState.treasury_sm
	var grain_before: int = CampaignState.winter_grain_t
	var active_before: int = CampaignState.black_banner_active
	var sworn_before: int = CampaignState.black_banner_sworn
	var wardens_before: int = CampaignState.domain_wardens
	var trust_before: Dictionary = CampaignState.character_trust.duplicate(true)
	var relations_before: Dictionary = CampaignState.polity_relations.duplicate(true)
	var electors_before: int = CampaignState.electors_pledged
	var offers: Array[Dictionary] = []
	var capture: Callable = func(dispatch: Dictionary) -> void:
		offers.append(dispatch.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)
	CampaignState.campaign_day = 41
	CampaignState.player_location_id = "frostgate"
	CampaignState.offer_featured_character_story_dispatch()
	assert_eq(offers.size(), 1)
	var dispatch: Dictionary = offers.pop_back()
	var selected: Dictionary = _choice(dispatch, 1)
	var pending_save: Dictionary = CampaignState.serialize_state()
	CampaignState.featured_character_story_cycle = StoryCycle.default_state()
	assert_true(CampaignState.deserialize_state(pending_save))
	assert_eq(int(CampaignState.featured_character_story_cycle["arcs"]["severan_korr"]["pending_stage"]), 0)
	var invalid: Dictionary = selected.duplicate(true)
	invalid["grain"] = 1000
	CampaignState.resolve_dispatch_choice(invalid)
	assert_eq(int(CampaignState.featured_character_story_cycle["arcs"]["severan_korr"]["stage"]), 0)
	CampaignState.resolve_dispatch_choice(selected)
	assert_eq(int(CampaignState.featured_character_story_cycle["arcs"]["severan_korr"]["stage"]), 1)
	assert_eq(CampaignState.treasury_sm, treasury_before)
	assert_eq(CampaignState.winter_grain_t, grain_before)
	assert_eq(CampaignState.black_banner_active, active_before)
	assert_eq(CampaignState.black_banner_sworn, sworn_before)
	assert_eq(CampaignState.domain_wardens, wardens_before)
	assert_eq(CampaignState.character_trust, trust_before)
	assert_eq(CampaignState.polity_relations, relations_before)
	assert_eq(CampaignState.electors_pledged, electors_before)
	var saved: Dictionary = CampaignState.serialize_state()
	CampaignState.featured_character_story_cycle = StoryCycle.default_state()
	assert_true(CampaignState.deserialize_state(saved))
	assert_eq(int(CampaignState.featured_character_story_cycle["arcs"]["severan_korr"]["stage"]), 1)
	assert_eq(int(CampaignState.featured_character_story_cycle["arcs"]["severan_korr"]["pending_stage"]), -1)
	CampaignState.dispatch_offered.disconnect(capture)
	CampaignState.campaign_day = day_before
	CampaignState.player_location_id = location_before

func test_legacy_saves_do_not_receive_retroactive_dispatches() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var legacy: Dictionary = backup.duplicate(true)
	legacy.erase("featured_character_story_cycle")
	legacy["campaign_day"] = 220
	assert_true(CampaignState.deserialize_state(legacy))
	for arc_id: String in StoryCycle.ARC_ORDER:
		var data: Dictionary = StoryCycle.ARC_DATA[arc_id] as Dictionary
		var arc_state: Dictionary = CampaignState.featured_character_story_cycle["arcs"][arc_id] as Dictionary
		assert_eq(int(arc_state["stage"]), 3, "%s must not interrupt an old save." % arc_id)
		assert_eq(str(arc_state["status"]), "legacy_migrated_not_retroactive")
	legacy["campaign_day"] = 40
	assert_true(CampaignState.deserialize_state(legacy))
	assert_eq(StoryCycle.active_arc_id(CampaignState.featured_character_story_cycle), "severan_korr")
	CampaignState.deserialize_state(backup)
