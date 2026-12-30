extends GutTest
## Regression coverage for the Aliya–Eldar Salt-Mire / Red Ford campaign arc.

func _clear_competing_dispatches() -> void:
	CampaignState.halvar_reckoning["pending_stage"] = -1
	CampaignState.eighth_measure["pending_stage"] = -1
	CampaignState.valedorn_rivalry["pending_stage"] = -1
	CampaignState.four_ledgers_state["pending_stage"] = -1
	CampaignState.weir_ford_state["pending_stage"] = -1
	CampaignState.black_stair_rivalry["pending_stage"] = -1
	CampaignState.sanctuary_cold_war["pending_stage"] = -1
	CampaignState.three_seal_crisis["pending_stage"] = -1
	CampaignState.silver_thaw_state["pending_stage"] = -1
	CampaignState.six_character_cycle["pending_stage"] = -1
	CampaignState.winter_broken_measures["pending_stage"] = -1
	CampaignState.ten_character_story_state = CampaignState._default_ten_character_story_state()

func _find_choice(dispatch: Dictionary, choice_id: String) -> Dictionary:
	for value: Variant in dispatch.get("choices", []) as Array:
		var choice: Dictionary = value as Dictionary
		if str(choice.get("aliya_salt_mire_choice", "")) == choice_id:
			return choice
	return {}

func test_three_stages_use_existing_locations_and_six_week_intervals() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var offers: Array[Dictionary] = []
	var capture: Callable = func(dispatch: Dictionary) -> void:
		offers.append(dispatch.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)
	_clear_competing_dispatches()
	CampaignState.campaign_day = 182
	CampaignState.player_location_id = "blackthorne_keep"
	CampaignState.treasury_sm = 1000
	CampaignState.winter_grain_t = 1900
	CampaignState.black_banner_active = 200
	CampaignState.electors_pledged = 1
	var aliya_trust_before: int = CampaignState.get_character_trust("aliya_jamiyeva")
	CampaignState.aliya_salt_mire = CampaignState._default_aliya_salt_mire_state()

	CampaignState.offer_aliya_salt_mire_dispatch()
	assert_eq(offers.size(), 0, "The arc must not begin before Day 183.")
	CampaignState.campaign_day = 183
	CampaignState.offer_aliya_salt_mire_dispatch()
	assert_eq(offers.size(), 1)
	var first: Dictionary = offers.pop_back()
	assert_eq(str(first.get("id", "")), "aliya_salt_mire_00")
	assert_eq((first.get("choices", []) as Array).size(), 3)
	var opening: Dictionary = _find_choice(first, "commission_chain_audit")
	assert_false(opening.is_empty())
	var treasury_before: int = CampaignState.treasury_sm
	CampaignState.resolve_dispatch_choice(opening)
	assert_eq(CampaignState.treasury_sm, treasury_before - 18)
	assert_eq(int(CampaignState.aliya_salt_mire.get("stage", -1)), 1)
	assert_eq(int(CampaignState.aliya_salt_mire.get("next_offer_day", 0)), 225)
	assert_eq(int(CampaignState.aliya_salt_mire.get("source_quality", 0)), 2)

	CampaignState.campaign_day = 224
	CampaignState.player_location_id = "redmill_market"
	CampaignState.offer_aliya_salt_mire_dispatch()
	assert_eq(offers.size(), 0, "The Red Ford comparison must wait forty-two days.")
	CampaignState.campaign_day = 225
	CampaignState.offer_aliya_salt_mire_dispatch()
	assert_eq(offers.size(), 1)
	var second: Dictionary = offers.pop_back()
	assert_eq(str(second.get("id", "")), "aliya_salt_mire_01")
	var market_copy: Dictionary = _find_choice(second, "witness_mara_tally")
	assert_false(market_copy.is_empty())
	CampaignState.resolve_dispatch_choice(market_copy)
	assert_eq(int(CampaignState.aliya_salt_mire.get("stage", -1)), 2)
	assert_eq(int(CampaignState.aliya_salt_mire.get("next_offer_day", 0)), 267)
	assert_eq(int(CampaignState.aliya_salt_mire.get("tally_quality", 0)), 1)
	assert_eq(str(CampaignState.aliya_salt_mire.get("route_assessment", "")), "limited_correspondence")

	CampaignState.campaign_day = 267
	CampaignState.player_location_id = "blackthorne_keep"
	CampaignState.offer_aliya_salt_mire_dispatch()
	assert_eq(offers.size(), 1)
	var third: Dictionary = offers.pop_back()
	assert_eq(str(third.get("id", "")), "aliya_salt_mire_02")
	var refer: Dictionary = _find_choice(third, "refer_limited_record")
	assert_false(refer.is_empty())
	CampaignState.resolve_dispatch_choice(refer)
	assert_eq(CampaignState.treasury_sm, treasury_before - 18 - 14 - 24)
	assert_eq(int(CampaignState.aliya_salt_mire.get("stage", -1)), 3)
	assert_eq(str(CampaignState.aliya_salt_mire.get("status", "")), "record_referred")
	assert_eq(str(CampaignState.aliya_salt_mire.get("route_assessment", "")), "limited_correspondence")
	assert_eq(CampaignState.winter_grain_t, 1900)
	assert_eq(CampaignState.black_banner_active, 200)
	assert_eq(CampaignState.electors_pledged, 1)
	assert_eq(CampaignState.get_character_trust("aliya_jamiyeva"), aliya_trust_before)

	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup), "Restore live campaign state after test.")

func test_location_pending_dispatch_and_forged_payload_are_rejected() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var offers: Array[Dictionary] = []
	var capture: Callable = func(dispatch: Dictionary) -> void:
		offers.append(dispatch.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)
	_clear_competing_dispatches()
	CampaignState.campaign_day = 183
	CampaignState.player_location_id = "redmill_market"
	CampaignState.treasury_sm = 500
	CampaignState.aliya_salt_mire = CampaignState._default_aliya_salt_mire_state()
	CampaignState.offer_aliya_salt_mire_dispatch()
	assert_eq(offers.size(), 0, "Stage zero is only offered at Blackthorne Keep.")

	CampaignState.player_location_id = "blackthorne_keep"
	CampaignState.eighth_measure["pending_stage"] = 0
	CampaignState.offer_aliya_salt_mire_dispatch()
	assert_eq(offers.size(), 0, "An existing open dispatch must never be overwritten.")
	CampaignState.eighth_measure["pending_stage"] = -1
	var ten_arcs: Dictionary = CampaignState.ten_character_story_state.get("arcs", {}) as Dictionary
	var first_ten_arc: Dictionary = ten_arcs["torvan_keld"] as Dictionary
	first_ten_arc["pending_stage"] = 0
	ten_arcs["torvan_keld"] = first_ten_arc
	CampaignState.ten_character_story_state["arcs"] = ten_arcs
	CampaignState.offer_aliya_salt_mire_dispatch()
	assert_eq(offers.size(), 0, "An open Ten Witnesses stage must keep exclusive use of the sovereign dispatch modal.")
	first_ten_arc["pending_stage"] = -1
	ten_arcs["torvan_keld"] = first_ten_arc
	CampaignState.ten_character_story_state["arcs"] = ten_arcs
	CampaignState.offer_aliya_salt_mire_dispatch()
	assert_eq(offers.size(), 1)
	var before: int = CampaignState.treasury_sm
	var forged: Dictionary = {
		"aliya_salt_mire_stage": 0,
		"aliya_salt_mire_choice": "commission_chain_audit",
		"sm": 0,
		"required_sm": 0,
		"grain": 0
	}
	CampaignState.resolve_dispatch_choice(forged)
	assert_eq(CampaignState.treasury_sm, before)
	assert_eq(int(CampaignState.aliya_salt_mire.get("stage", -1)), 0)
	assert_eq(int(CampaignState.aliya_salt_mire.get("pending_stage", -1)), 0)
	var real_choice: Dictionary = _find_choice(offers[0], "commission_chain_audit")
	CampaignState.offer_ten_character_story_dispatch()
	assert_eq(offers.size(), 1, "The Ten Witnesses controller must not overwrite an open Salt-Mire decision.")
	CampaignState.player_location_id = "redmill_market"
	CampaignState.resolve_dispatch_choice(real_choice)
	assert_eq(int(CampaignState.aliya_salt_mire.get("stage", -1)), 0, "A choice cannot resolve after the player leaves its location gate.")
	CampaignState.player_location_id = "blackthorne_keep"
	CampaignState.resolve_dispatch_choice(real_choice)
	assert_eq(int(CampaignState.aliya_salt_mire.get("stage", -1)), 1)
	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup))

func test_save_load_and_legacy_migration_preserve_v6_without_retroactive_offer() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	_clear_competing_dispatches()
	CampaignState.campaign_day = 225
	CampaignState.player_location_id = "redmill_market"
	CampaignState.aliya_salt_mire = CampaignState._default_aliya_salt_mire_state()
	CampaignState.aliya_salt_mire["stage"] = 1
	CampaignState.aliya_salt_mire["next_offer_day"] = 225
	CampaignState.aliya_salt_mire["opening_choice"] = "commission_chain_audit"
	CampaignState.aliya_salt_mire["source_quality"] = 2
	CampaignState.aliya_salt_mire["pending_stage"] = 1
	var saved: Dictionary = CampaignState.serialize_state()
	CampaignState.aliya_salt_mire = CampaignState._default_aliya_salt_mire_state()
	assert_true(CampaignState.deserialize_state(saved))
	assert_eq(int(CampaignState.aliya_salt_mire.get("pending_stage", -1)), 1)
	assert_eq(str(CampaignState.aliya_salt_mire.get("opening_choice", "")), "commission_chain_audit")
	assert_gte(int(CampaignState.SAVE_VERSION), 6)

	var legacy: Dictionary = saved.duplicate(true)
	legacy.erase("aliya_salt_mire")
	legacy["campaign_day"] = 267
	assert_true(CampaignState.deserialize_state(legacy))
	assert_eq(int(CampaignState.aliya_salt_mire.get("stage", -1)), 3)
	assert_eq(str(CampaignState.aliya_salt_mire.get("status", "")), "legacy_migrated_not_retroactive")

	assert_true(CampaignState.deserialize_state(backup))

func test_all_nine_choices_are_valid_and_cost_only_their_listed_silver() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	_clear_competing_dispatches()
	CampaignState.treasury_sm = 1000
	var expected: Dictionary = {
		"commission_chain_audit": -18,
		"protect_witness_names": -12,
		"hold_for_origin": 0,
		"match_three_columns": -20,
		"witness_mara_tally": -14,
		"preserve_conflict": 0,
		"refer_limited_record": -24,
		"seal_private_archive": 0,
		"invite_voluntary_testimony": -18
	}
	var locations: Array[String] = ["blackthorne_keep", "redmill_market", "blackthorne_keep"]
	for stage: int in range(3):
		CampaignState.campaign_day = 183 + (stage * 42)
		CampaignState.player_location_id = locations[stage]
		CampaignState.aliya_salt_mire = CampaignState._default_aliya_salt_mire_state()
		CampaignState.aliya_salt_mire["stage"] = stage
		CampaignState.aliya_salt_mire["pending_stage"] = stage
		CampaignState.aliya_salt_mire["next_offer_day"] = CampaignState.campaign_day
		if stage >= 1:
			CampaignState.aliya_salt_mire["opening_choice"] = "commission_chain_audit"
			CampaignState.aliya_salt_mire["source_quality"] = 2
		if stage >= 2:
			CampaignState.aliya_salt_mire["red_ford_choice"] = "witness_mara_tally"
			CampaignState.aliya_salt_mire["tally_quality"] = 1
		var dispatch: Dictionary = CampaignState._build_aliya_salt_mire_dispatch(stage)
		assert_eq((dispatch.get("choices", []) as Array).size(), 3)
		for choice_v: Variant in dispatch.get("choices", []) as Array:
			var choice: Dictionary = choice_v as Dictionary
			var choice_id: String = str(choice.get("aliya_salt_mire_choice", ""))
			assert_true(expected.has(choice_id), "Every authored choice must be in the approved choice register.")
			assert_eq(int(choice.get("sm", 0)), int(expected.get(choice_id, 999)))
			assert_eq(int(choice.get("required_sm", 0)), absi(int(expected.get(choice_id, 0))))
			assert_eq(int(choice.get("grain", 0)), 0)
			assert_true(CampaignState._can_resolve_aliya_salt_mire_choice(choice))
	assert_eq(expected.size(), 9)
	assert_true(CampaignState.deserialize_state(backup))
