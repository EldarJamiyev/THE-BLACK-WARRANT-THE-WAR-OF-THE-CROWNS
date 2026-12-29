extends GutTest
## Five independent jurisdiction cases; exercises the live CampaignState dispatch and v6 save path.

func _clear_pending_dispatches() -> void:
	CampaignState.halvar_reckoning["pending_stage"] = -1
	CampaignState.eighth_measure["pending_stage"] = -1
	CampaignState.valedorn_rivalry["pending_stage"] = -1
	CampaignState.four_ledgers_state["pending_stage"] = -1
	CampaignState.black_stair_rivalry["pending_stage"] = -1
	CampaignState.sanctuary_cold_war["pending_stage"] = -1
	CampaignState.weir_ford_state["pending_stage"] = -1
	CampaignState.three_seal_crisis["pending_stage"] = -1
	CampaignState.silver_thaw_state["pending_stage"] = -1
	CampaignState.six_character_cycle["pending_stage"] = -1
	CampaignState.winter_broken_measures["pending_stage"] = -1
	CampaignState.aliya_salt_mire["pending_stage"] = -1
	CampaignState.ten_character_story_state = CampaignState._default_ten_character_story_state()

func _choice(dispatch: Dictionary, choice_id: String) -> Dictionary:
	for item_v: Variant in dispatch.get("choices", []) as Array:
		var item: Dictionary = item_v as Dictionary
		if str(item.get("five_accounts_choice", "")) == choice_id:
			return item
	return {}

func test_five_cases_are_location_gated_save_safe_and_mechanically_bounded() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var offers: Array[Dictionary] = []
	var capture: Callable = func(dispatch: Dictionary) -> void:
		offers.append(dispatch.duplicate(true))
	_clear_pending_dispatches()
	CampaignState.dispatch_offered.connect(capture)
	CampaignState.five_accounts_state = CampaignState._default_five_accounts_state()
	CampaignState.campaign_day = CampaignState.FIVE_ACCOUNTS_FIRST_DAY
	CampaignState.player_location_id = "blackthorne_keep"
	CampaignState.speed = 2
	var treasury_before: int = CampaignState.treasury_sm
	var grain_before: int = CampaignState.winter_grain_t
	var troops_before: int = CampaignState.black_banner_active
	var party_before: Array[Dictionary] = CampaignState.party_troops.duplicate(true)
	var trust_before: Dictionary = CampaignState.character_trust.duplicate(true)
	var relations_before: Dictionary = CampaignState.polity_relations.duplicate(true)
	var electors_before: Dictionary = CampaignState.elector_standings.duplicate(true)
	var pledged_before: int = CampaignState.electors_pledged
	var character_count_before: int = Vault.characters.size()
	var locations: Array[String] = ["rimegard", "valedorn_city", "krakens_reach", "tiravel", "silvercross"]
	var ids: Array[String] = ["five_accounts_00", "five_accounts_01", "five_accounts_02", "five_accounts_03", "five_accounts_04"]
	var free_choices: Array[String] = ["request_paired_tally", "withhold_forfeiture_recognition", "decline_company_contract", "reserve_border_judgment", "exclude_confession_as_proof"]
	for location_id: String in locations:
		assert_true(Vault.settlements_by_id.has(location_id), "Every case must use an existing settlement: %s" % location_id)
	CampaignState.offer_five_accounts_dispatch()
	assert_eq(offers.size(), 0, "The first case cannot appear before the player reaches Rimegard.")
	CampaignState.player_location_id = locations[0]
	CampaignState.offer_five_accounts_dispatch()
	assert_eq(offers.size(), 1)
	assert_eq(CampaignState.speed, 0, "The normal sovereign dispatch must smart-pause.")

	for stage: int in range(CampaignState.FIVE_ACCOUNTS_STAGE_COUNT):
		if stage > 0:
			CampaignState.campaign_day = CampaignState.FIVE_ACCOUNTS_FIRST_DAY + stage * CampaignState.FIVE_ACCOUNTS_INTERVAL_DAYS
			CampaignState.player_location_id = locations[stage]
			CampaignState.offer_five_accounts_dispatch()
			assert_eq(offers.size(), 1, "Each case waits for its own location and five-day interval.")
		var dispatch: Dictionary = offers.pop_back()
		assert_eq(str(dispatch.get("id", "")), ids[stage])
		assert_eq((dispatch.get("choices", []) as Array).size(), 3)
		var expected_openings: Array[String] = ["paired wooden tally", "Estate Regent Vaelor Drenn", "Harvek Sorn", "Prince-Marshal Karsen Vey", "Savel Drusk"]
		assert_true(str(dispatch.get("body", "")).contains(expected_openings[stage]))
		if stage == 0:
			assert_true(str(dispatch.get("body", "")).contains("paired wooden tally"))
			var paid: Dictionary = _choice(dispatch, "fund_grain_audit").duplicate(true)
			paid["sm"] = 0
			CampaignState.resolve_dispatch_choice(paid)
			assert_eq(int(CampaignState.five_accounts_state.get("stage", -1)), 0, "A forged treasury cost must not resolve.")
			assert_eq(CampaignState.treasury_sm, treasury_before)
			var pending_save: Dictionary = CampaignState.serialize_state()
			CampaignState.five_accounts_state = CampaignState._default_five_accounts_state()
			assert_true(CampaignState.deserialize_state(pending_save), "A pending case must survive save/load.")
			assert_eq(int(CampaignState.five_accounts_state.get("pending_stage", -1)), 0)
		var free_choice: Dictionary = _choice(dispatch, free_choices[stage])
		assert_false(free_choice.is_empty())
		var forged: Dictionary = free_choice.duplicate(true)
		forged["grain"] = 200
		CampaignState.resolve_dispatch_choice(forged)
		assert_eq(int(CampaignState.five_accounts_state.get("stage", -1)), stage, "The case must reject injected resource effects.")
		forged = free_choice.duplicate(true)
		forged["elector"] = "goldmere"
		CampaignState.resolve_dispatch_choice(forged)
		assert_eq(int(CampaignState.five_accounts_state.get("stage", -1)), stage, "The case must not inject an Elector pledge.")
		CampaignState.resolve_dispatch_choice(free_choice)
		assert_eq(int(CampaignState.five_accounts_state.get("stage", -1)), stage + 1)
		assert_eq(int(CampaignState.five_accounts_state.get("pending_stage", 99)), -1)
	assert_eq(str(CampaignState.five_accounts_state.get("status", "")), "complete")
	assert_eq((CampaignState.five_accounts_state.get("choice_history", []) as Array).size(), 5)
	assert_eq((CampaignState.five_accounts_state.get("obligation_ledger", []) as Array).size(), 5)
	assert_eq(CampaignState.treasury_sm, treasury_before)
	assert_eq(CampaignState.winter_grain_t, grain_before)
	assert_eq(CampaignState.black_banner_active, troops_before)
	assert_eq(CampaignState.party_troops, party_before)
	assert_eq(CampaignState.character_trust, trust_before)
	assert_eq(CampaignState.polity_relations, relations_before)
	assert_eq(CampaignState.elector_standings, electors_before)
	assert_eq(CampaignState.electors_pledged, pledged_before)
	assert_eq(Vault.characters.size(), character_count_before, "The case figures are not silently added to the canonical character registry.")
	assert_eq(CampaignState.SAVE_VERSION, 6)
	var completed_save: Dictionary = CampaignState.serialize_state()
	CampaignState.five_accounts_state = CampaignState._default_five_accounts_state()
	assert_true(CampaignState.deserialize_state(completed_save))
	assert_eq(str(CampaignState.five_accounts_state.get("status", "")), "complete")
	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup))

func test_pre_arc_saves_are_not_retroactively_assigned_the_five_cases() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var legacy: Dictionary = CampaignState.serialize_state()
	legacy.erase("five_accounts_state")
	legacy["campaign_day"] = CampaignState.FIVE_ACCOUNTS_FIRST_DAY
	assert_true(CampaignState.deserialize_state(legacy))
	assert_eq(int(CampaignState.five_accounts_state.get("stage", -1)), CampaignState.FIVE_ACCOUNTS_STAGE_COUNT)
	assert_eq(str(CampaignState.five_accounts_state.get("status", "")), "legacy_migrated_not_retroactive")
	legacy["campaign_day"] = CampaignState.FIVE_ACCOUNTS_FIRST_DAY - 1
	assert_true(CampaignState.deserialize_state(legacy))
	assert_eq(int(CampaignState.five_accounts_state.get("stage", -1)), 0)
	assert_eq(str(CampaignState.five_accounts_state.get("status", "")), "not_started")
	assert_true(CampaignState.deserialize_state(backup))
