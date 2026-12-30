extends GutTest
## Regression coverage for the six-character Winter Ledger and evidence-gated Zarek identity.

func _clear_shared_dispatches() -> void:
	CampaignState.halvar_reckoning = CampaignState._default_halvar_reckoning_state()
	CampaignState.halvar_reckoning["stage"] = CampaignState.HALVAR_RECKONING_STAGE_COUNT
	CampaignState.halvar_reckoning["pending_stage"] = -1
	CampaignState.eighth_measure = CampaignState._default_eighth_measure_state()
	CampaignState.eighth_measure["pending_stage"] = -1
	CampaignState.valedorn_rivalry = CampaignState._default_valedorn_rivalry_state()
	CampaignState.valedorn_rivalry["pending_stage"] = -1
	CampaignState.four_ledgers_state = CampaignState._default_four_ledgers_state()
	CampaignState.four_ledgers_state["pending_stage"] = -1
	CampaignState.black_stair_rivalry = CampaignState._default_black_stair_rivalry_state()
	CampaignState.black_stair_rivalry["pending_stage"] = -1
	CampaignState.sanctuary_cold_war = CampaignState._default_sanctuary_cold_war_state()
	CampaignState.sanctuary_cold_war["stage"] = CampaignState.SANCTUARY_COLD_WAR_STAGE_COUNT
	CampaignState.sanctuary_cold_war["pending_stage"] = -1
	CampaignState.weir_ford_state = CampaignState._default_weir_ford_state()
	CampaignState.weir_ford_state["pending_stage"] = -1
	CampaignState.three_seal_crisis = CampaignState._default_three_seal_crisis_state()
	CampaignState.three_seal_crisis["stage"] = CampaignState.THREE_SEAL_CRISIS_STAGE_COUNT
	CampaignState.three_seal_crisis["pending_stage"] = -1
	CampaignState.silver_thaw_state["pending_stage"] = -1

func _choice(dispatch: Dictionary, wanted: String) -> Dictionary:
	for item_v: Variant in dispatch.get("choices", []) as Array:
		var item: Dictionary = item_v as Dictionary
		if str(item.get("six_character_cycle_choice", "")) == wanted:
			return item
	return {}

func test_six_stages_run_in_order_and_preserve_resources_and_authority() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var offers: Array[Dictionary] = []
	var capture: Callable = func(dispatch: Dictionary) -> void:
		offers.append(dispatch.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)
	_clear_shared_dispatches()
	CampaignState.six_character_cycle = CampaignState._default_six_character_cycle_state()
	CampaignState.campaign_day = 35
	CampaignState.speed = 2
	var treasury_before: int = CampaignState.treasury_sm
	var grain_before: int = CampaignState.winter_grain_t
	var troops_before: int = CampaignState.black_banner_active
	var trust_before: Dictionary = CampaignState.character_trust.duplicate(true)
	CampaignState.halvar_reckoning["stage"] = CampaignState.HALVAR_RECKONING_STAGE_COUNT - 1
	CampaignState.offer_six_character_cycle_dispatch()
	assert_eq(offers.size(), 0, "The cycle waits for the existing Halvar reckoning.")
	CampaignState.halvar_reckoning["stage"] = CampaignState.HALVAR_RECKONING_STAGE_COUNT
	CampaignState.silver_thaw_state["pending_stage"] = 0
	CampaignState.offer_six_character_cycle_dispatch()
	assert_eq(offers.size(), 0, "The cycle must not overlap a pending Silver Thaw dispatch.")
	CampaignState.silver_thaw_state["pending_stage"] = -1
	CampaignState.campaign_day = 36
	CampaignState.offer_six_character_cycle_dispatch()
	assert_eq(offers.size(), 1)
	var first: Dictionary = offers.pop_back()
	assert_eq(str(first.get("id", "")), "six_character_cycle_00")
	assert_true(str(first.get("body", "")).contains("3–4 tonnes"))
	assert_eq((first.get("choices", []) as Array).size(), 3)
	assert_eq(CampaignState.speed, 0)
	var injected: Dictionary = _choice(first, "audit_mount_readiness").duplicate(true)
	injected["grain"] = -20
	assert_false(CampaignState._can_resolve_six_character_cycle_choice(injected), "The chain cannot debit human winter grain for horse fodder.")
	injected = _choice(first, "audit_mount_readiness").duplicate(true)
	injected["trust_character"] = "eldar_garamov"
	injected["trust_delta"] = -5
	assert_false(CampaignState._can_resolve_six_character_cycle_choice(injected), "The chain cannot mutate trust outside its decision ledger.")
	CampaignState.resolve_dispatch_choice(_choice(first, "audit_mount_readiness"))
	assert_eq(int(CampaignState.six_character_cycle.get("stage", -1)), 1)
	assert_eq(int(CampaignState.six_character_cycle.get("next_offer_day", 0)), 41)

	var expected_ids: Array[String] = ["six_character_cycle_01", "six_character_cycle_02", "six_character_cycle_03", "six_character_cycle_04", "six_character_cycle_05"]
	var selected_ids: Array[String] = ["separate_grain_claims", "verify_custody_name", "disclose_household_exposure", "survey_forest_blazes", "protect_neutral_triage"]
	var days: Array[int] = [41, 46, 51, 56, 61]
	CampaignState.halvar_reckoning["evidence_fragments"] = 2
	for i: int in range(5):
		CampaignState.campaign_day = days[i]
		CampaignState.offer_six_character_cycle_dispatch()
		assert_eq(offers.size(), 1, "Each stage is offered only after its five-day interval.")
		var dispatch: Dictionary = offers.pop_back()
		assert_eq(str(dispatch.get("id", "")), expected_ids[i])
		if i == 2:
			assert_true(str(dispatch.get("body", "")).contains("Zarek Shivergaol"), "The name appears only after the second-source check.")
		var selected: Dictionary = _choice(dispatch, selected_ids[i])
		assert_false(selected.is_empty())
		CampaignState.resolve_dispatch_choice(selected)
	assert_eq(int(CampaignState.six_character_cycle.get("stage", -1)), CampaignState.SIX_CHARACTER_CYCLE_STAGE_COUNT)
	assert_eq(str(CampaignState.six_character_cycle.get("status", "")), "complete")
	assert_true(bool(CampaignState.six_character_cycle.get("warden_identity_known", false)))
	assert_eq((CampaignState.six_character_cycle.get("choice_history", []) as Array).size(), 6)
	assert_eq((CampaignState.six_character_cycle.get("obligation_ledger", []) as Array).size(), 6)
	assert_eq(CampaignState.treasury_sm, treasury_before)
	assert_eq(CampaignState.winter_grain_t, grain_before)
	assert_eq(CampaignState.black_banner_active, troops_before)
	assert_eq(CampaignState.character_trust, trust_before)
	assert_gte(CampaignState.SAVE_VERSION, 6)
	var saved: Dictionary = CampaignState.serialize_state()
	CampaignState.six_character_cycle = CampaignState._default_six_character_cycle_state()
	assert_true(CampaignState.deserialize_state(saved))
	assert_true(bool(CampaignState.six_character_cycle.get("warden_identity_known", false)))
	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup))

func test_warden_name_is_hidden_without_two_source_verification() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	_clear_shared_dispatches()
	CampaignState.six_character_cycle = CampaignState._default_six_character_cycle_state()
	CampaignState.campaign_day = 46
	CampaignState.halvar_reckoning["evidence_fragments"] = 1
	CampaignState.six_character_cycle["stage"] = 2
	CampaignState.six_character_cycle["pending_stage"] = 2
	var hidden: Dictionary = CampaignState._build_six_character_cycle_dispatch(2)
	assert_false(str(hidden.get("body", "")).contains("Zarek Shivergaol"))
	assert_true(_choice(hidden, "verify_custody_name").is_empty(), "The name-check option is not offered below the two-source threshold.")
	var invalid: Dictionary = {
		"six_character_cycle_stage": 2,
		"six_character_cycle_choice": "verify_custody_name",
		"six_character_cycle_counterparty": "Odran Voss",
		"six_character_cycle_obligation": "Name match"
	}
	assert_false(CampaignState._can_resolve_six_character_cycle_choice(invalid))
	assert_true(CampaignState.deserialize_state(backup))

func test_public_archive_does_not_disclose_zarek_before_the_identity_gate() -> void:
	var story: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/story_cards.json")) as Dictionary
	assert_false(story.is_empty())
	for card_v: Variant in story.get("cards", []) as Array:
		var card: Dictionary = card_v as Dictionary
		assert_false(str(card.get("entry", "")).contains("Zarek Shivergaol"), "Public Archive text must not expose Zarek's personal name.")

func test_old_saves_do_not_receive_a_retroactive_chain() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var legacy: Dictionary = backup.duplicate(true)
	legacy.erase("six_character_cycle")
	legacy["campaign_day"] = 80
	assert_true(CampaignState.deserialize_state(legacy))
	assert_eq(int(CampaignState.six_character_cycle.get("stage", -1)), CampaignState.SIX_CHARACTER_CYCLE_STAGE_COUNT)
	assert_eq(str(CampaignState.six_character_cycle.get("status", "")), "legacy_migrated_not_retroactive")
	legacy["campaign_day"] = 1
	assert_true(CampaignState.deserialize_state(legacy))
	assert_eq(int(CampaignState.six_character_cycle.get("stage", -1)), 0)
	assert_eq(int(CampaignState.six_character_cycle.get("next_offer_day", 0)), CampaignState.SIX_CHARACTER_CYCLE_FIRST_DAY)
	assert_true(CampaignState.deserialize_state(backup))
