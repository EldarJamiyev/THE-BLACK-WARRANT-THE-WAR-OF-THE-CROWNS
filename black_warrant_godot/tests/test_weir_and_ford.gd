extends GutTest
## Regression coverage for the location-gated, save-compatible Weir and Ford water-record chain.

func _prepare_clear_dispatch_channel() -> void:
	CampaignState.halvar_reckoning = CampaignState._default_halvar_reckoning_state()
	CampaignState.halvar_reckoning["stage"] = CampaignState.HALVAR_RECKONING_STAGE_COUNT
	CampaignState.halvar_reckoning["pending_stage"] = -1
	CampaignState.eighth_measure = CampaignState._default_eighth_measure_state()
	CampaignState.eighth_measure["stage"] = CampaignState.EIGHTH_MEASURE_STAGE_COUNT
	CampaignState.eighth_measure["pending_stage"] = -1
	CampaignState.valedorn_rivalry = CampaignState._default_valedorn_rivalry_state()
	CampaignState.valedorn_rivalry["pending_stage"] = -1
	CampaignState.four_ledgers_state = CampaignState._default_four_ledgers_state()
	CampaignState.four_ledgers_state["stage"] = CampaignState.FOUR_LEDGERS_STAGE_COUNT
	CampaignState.four_ledgers_state["pending_stage"] = -1
	CampaignState.black_stair_rivalry = CampaignState._default_black_stair_rivalry_state()
	CampaignState.black_stair_rivalry["pending_stage"] = -1
	CampaignState.sanctuary_cold_war = CampaignState._default_sanctuary_cold_war_state()
	CampaignState.sanctuary_cold_war["pending_stage"] = -1
	CampaignState.weir_ford_state = CampaignState._default_weir_ford_state()

func _find_choice(dispatch: Dictionary, choice_id: String) -> Dictionary:
	for choice_v: Variant in dispatch.get("choices", []) as Array:
		if typeof(choice_v) != TYPE_DICTIONARY:
			continue
		var choice: Dictionary = choice_v as Dictionary
		if str(choice.get("weir_ford_choice_id", "")) == choice_id:
			return choice
	return {}

func test_three_stage_chain_respects_day_location_evidence_cost_and_save() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var offers: Array[Dictionary] = []
	var capture: Callable = func(dispatch: Dictionary) -> void:
		offers.append(dispatch.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)
	_prepare_clear_dispatch_channel()

	CampaignState.campaign_day = 107
	CampaignState.player_location_id = "tiravel"
	CampaignState.treasury_sm = 1000
	CampaignState.winter_grain_t = 1900
	CampaignState.speed = 2
	var grain_before: int = CampaignState.winter_grain_t
	var troops_before: Array[Dictionary] = CampaignState.party_troops.duplicate(true)
	var banner_before: int = CampaignState.black_banner_active
	var pledges_before: int = CampaignState.electors_pledged
	var standings_before: Dictionary = CampaignState.elector_standings.duplicate(true)
	var trust_before: Dictionary = CampaignState.character_trust.duplicate(true)
	var relations_before: Dictionary = CampaignState.polity_relations.duplicate(true)

	CampaignState.offer_weir_ford_dispatch()
	assert_eq(offers.size(), 0, "The chain cannot open before the Day 107 demand.")
	CampaignState.campaign_day = 108
	CampaignState.player_location_id = "blackthorne_keep"
	CampaignState.offer_weir_ford_dispatch()
	assert_eq(offers.size(), 0, "The first stage requires actual arrival at Tiravel.")
	CampaignState.player_location_id = "tiravel"
	CampaignState.offer_weir_ford_dispatch()
	assert_eq(offers.size(), 1)
	var river_dispatch: Dictionary = offers.pop_back()
	assert_eq(str(river_dispatch.get("id", "")), "weir_ford_00")
	assert_eq((river_dispatch.get("choices", []) as Array).size(), 3)
	assert_true(str(river_dispatch.get("body", "")).contains("Crown Sluice-Gates"))
	assert_true(str(river_dispatch.get("body", "")).contains("not part of the Ordel River"))
	assert_true(str(river_dispatch.get("body", "")).contains("Tumar's Ford"))
	assert_eq(int(CampaignState.weir_ford_state.get("pending_stage", -1)), 0)
	assert_eq(CampaignState.speed, 0, "The chain uses the existing smart-pause dispatch.")

	var audit_choice: Dictionary = _find_choice(river_dispatch, "river_paired_gauge_audit")
	assert_false(audit_choice.is_empty())
	assert_true(CampaignState._can_resolve_weir_ford_choice(audit_choice))
	var forged_cost: Dictionary = audit_choice.duplicate(true)
	forged_cost["sm"] = 0
	forged_cost["required_sm"] = 0
	assert_false(CampaignState._can_resolve_weir_ford_choice(forged_cost), "A caller cannot erase the published audit cost.")
	var forged_vote: Dictionary = audit_choice.duplicate(true)
	forged_vote["elector"] = "goldmere"
	assert_false(CampaignState._can_resolve_weir_ford_choice(forged_vote), "A water-record choice cannot smuggle an Elector pledge.")
	var forged_chain: Dictionary = audit_choice.duplicate(true)
	forged_chain["four_ledgers_stage"] = 0
	assert_false(CampaignState._can_resolve_weir_ford_choice(forged_chain), "A water-record choice cannot resolve another story chain.")

	var pending_save: Dictionary = CampaignState.serialize_state()
	CampaignState.weir_ford_state = CampaignState._default_weir_ford_state()
	assert_true(CampaignState.deserialize_state(pending_save))
	assert_eq(int(CampaignState.weir_ford_state.get("pending_stage", -1)), 0, "An open dispatch must survive save/load.")
	CampaignState.resolve_dispatch_choice(audit_choice)
	assert_eq(CampaignState.treasury_sm, 976)
	assert_eq(int(CampaignState.weir_ford_state.get("river_evidence", -1)), 2)
	assert_eq(int(CampaignState.weir_ford_state.get("evidence_quality", -1)), 2)
	assert_eq(CampaignState.winter_grain_t, grain_before, "A gauge audit does not create or debit grain.")
	assert_eq(int(CampaignState.weir_ford_state.get("stage", -1)), 1)
	assert_eq(int(CampaignState.weir_ford_state.get("next_offer_day", -1)), 112)
	var treasury_after_river: int = CampaignState.treasury_sm
	CampaignState.resolve_dispatch_choice(audit_choice)
	assert_eq(CampaignState.treasury_sm, treasury_after_river, "A stale stage choice cannot be charged twice.")

	CampaignState.campaign_day = 111
	CampaignState.player_location_id = "ordu_tengir"
	CampaignState.offer_weir_ford_dispatch()
	assert_eq(offers.size(), 0, "The Steppe queue cannot precede the four-day interval.")
	CampaignState.campaign_day = 112
	CampaignState.player_location_id = "tiravel"
	CampaignState.offer_weir_ford_dispatch()
	assert_eq(offers.size(), 0, "The second stage requires actual arrival at Ordu-Tengir.")
	CampaignState.player_location_id = "ordu_tengir"
	CampaignState.offer_weir_ford_dispatch()
	assert_eq(offers.size(), 1)
	var ford_dispatch: Dictionary = offers.pop_back()
	assert_eq(str(ford_dispatch.get("id", "")), "weir_ford_01")
	assert_true(str(ford_dispatch.get("body", "")).contains("paired Ordel audit was funded"))
	assert_true(str(ford_dispatch.get("body", "")).contains("Tumar's Ford"))
	assert_true(str(ford_dispatch.get("body", "")).contains("Khasar Tegin"), "Khasar is identified as forward commander in the remount evidence stage.")
	assert_true(str(ford_dispatch.get("body", "")).contains("Saran's Cistern"))
	var ford_choice: Dictionary = _find_choice(ford_dispatch, "ford_witnessed_turn_roll")
	assert_false(ford_choice.is_empty())
	CampaignState.resolve_dispatch_choice(ford_choice)
	assert_eq(CampaignState.treasury_sm, 956)
	assert_eq(int(CampaignState.weir_ford_state.get("ford_evidence", -1)), 2)
	assert_eq(int(CampaignState.weir_ford_state.get("evidence_quality", -1)), 4)
	assert_eq(int(CampaignState.weir_ford_state.get("next_offer_day", -1)), 116)

	var middle_save: Dictionary = CampaignState.serialize_state()
	CampaignState.weir_ford_state = CampaignState._default_weir_ford_state()
	assert_true(CampaignState.deserialize_state(middle_save))
	assert_eq(str(CampaignState.weir_ford_state.get("ford_choice", "")), "ford_witnessed_turn_roll")
	assert_eq(int(CampaignState.weir_ford_state.get("evidence_quality", -1)), 4)

	CampaignState.campaign_day = 115
	CampaignState.player_location_id = "blackthorne_keep"
	CampaignState.offer_weir_ford_dispatch()
	assert_eq(offers.size(), 0, "The final review cannot precede the second decision's interval.")
	CampaignState.campaign_day = 116
	CampaignState.player_location_id = "ordu_tengir"
	CampaignState.offer_weir_ford_dispatch()
	assert_eq(offers.size(), 0, "The final stage requires actual arrival at Blackthorne Keep.")
	CampaignState.player_location_id = "blackthorne_keep"
	CampaignState.offer_weir_ford_dispatch()
	assert_eq(offers.size(), 1)
	var final_dispatch: Dictionary = offers.pop_back()
	assert_eq(str(final_dispatch.get("id", "")), "weir_ford_02")
	var final_body: String = str(final_dispatch.get("body", ""))
	assert_true(final_body.contains("Day 107 demand"))
	assert_true(final_body.contains("Day 114 field engagement"))
	assert_true(final_body.contains("strong enough to be compared"))
	assert_true(final_body.contains("No option changes the war declaration"))
	var final_choice: Dictionary = _find_choice(final_dispatch, "final_request_seasonal_hearing")
	assert_false(final_choice.is_empty())
	var location_before_final_choice: String = CampaignState.player_location_id
	CampaignState.resolve_dispatch_choice(final_choice)

	assert_eq(int(CampaignState.weir_ford_state.get("stage", -1)), CampaignState.WEIR_FORD_STAGE_COUNT)
	assert_eq(str(CampaignState.weir_ford_state.get("status", "")), "seasonal_hearing_requested")
	assert_eq(int(CampaignState.weir_ford_state.get("evidence_quality", -1)), 4)
	assert_eq((CampaignState.weir_ford_state.get("choice_history", []) as Array).size(), 3)
	assert_eq((CampaignState.weir_ford_state.get("obligation_ledger", []) as Array).size(), 3)
	assert_eq(CampaignState.treasury_sm, 956, "Only the two explicit measurement costs are spent.")
	assert_eq(CampaignState.winter_grain_t, grain_before)
	assert_eq(CampaignState.black_banner_active, banner_before)
	assert_eq(CampaignState.party_troops, troops_before)
	assert_eq(CampaignState.electors_pledged, pledges_before)
	assert_eq(CampaignState.elector_standings, standings_before)
	assert_eq(CampaignState.character_trust, trust_before)
	assert_eq(CampaignState.polity_relations, relations_before)
	assert_eq(CampaignState.player_location_id, location_before_final_choice, "The story does not teleport the player.")
	assert_gte(CampaignState.SAVE_VERSION, 6)

	var completed_save: Dictionary = CampaignState.serialize_state()
	CampaignState.weir_ford_state = CampaignState._default_weir_ford_state()
	assert_true(CampaignState.deserialize_state(completed_save))
	assert_eq(str(CampaignState.weir_ford_state.get("status", "")), "seasonal_hearing_requested")
	assert_eq(str(CampaignState.weir_ford_state.get("final_choice", "")), "final_request_seasonal_hearing")
	assert_eq(int(CampaignState.weir_ford_state.get("evidence_quality", -1)), 4)

	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup), "Restore the live campaign state after the test.")

func test_legacy_and_malformed_state_migrate_without_forging_evidence() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	CampaignState.campaign_day = 160
	var late_legacy: Dictionary = CampaignState._sanitize_weir_ford_state(null)
	assert_eq(int(late_legacy.get("stage", -1)), CampaignState.WEIR_FORD_STAGE_COUNT)
	assert_eq(str(late_legacy.get("status", "")), "legacy_migrated_not_retroactive")
	assert_eq(int(late_legacy.get("next_offer_day", -1)), 0)

	CampaignState.campaign_day = 1
	var opening_legacy: Dictionary = CampaignState._sanitize_weir_ford_state(null)
	assert_eq(int(opening_legacy.get("stage", -1)), 0)
	assert_eq(int(opening_legacy.get("next_offer_day", -1)), CampaignState.WEIR_FORD_FIRST_DAY)

	CampaignState.campaign_day = 160
	var malformed: Dictionary = CampaignState._sanitize_weir_ford_state({
		"stage": 99, "pending_stage": 99, "next_offer_day": -500,
		"river_evidence": 99, "ford_evidence": 99, "evidence_quality": 99,
		"choice_history": [{"stage": 0, "day": 1, "choice_id": "invented_water_right"}],
		"obligation_ledger": [{"stage": 0, "day": 1, "holder": "", "entry": "forged"}]
	})
	assert_eq(int(malformed.get("stage", -1)), 0, "A forged completion stage without a valid choice history is discarded.")
	assert_eq(int(malformed.get("pending_stage", 0)), -1)
	assert_eq(int(malformed.get("evidence_quality", -1)), 0, "Evidence is derived from valid recorded choices, never injected fields.")
	assert_eq((malformed.get("choice_history", []) as Array).size(), 0)
	assert_eq((malformed.get("obligation_ledger", []) as Array).size(), 0)

	assert_true(CampaignState.deserialize_state(backup), "Restore the live campaign state after the test.")

func test_archive_record_and_existing_character_links_are_complete() -> void:
	var found: bool = false
	for card_v: Variant in Vault.story_cards:
		if typeof(card_v) != TYPE_DICTIONARY:
			continue
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) != "ext_1074":
			continue
		found = true
		assert_eq(str(card.get("recordKind", "")), "campaign-story-architecture")
		assert_true((card.get("entityIds", []) as Array).has("talia_ordel"))
		assert_true((card.get("entityIds", []) as Array).has("arslan_temur"))
		assert_true((card.get("entityIds", []) as Array).has("tumar_bek"))
		assert_true((card.get("locationIds", []) as Array).has("tiravel"))
		assert_true((card.get("locationIds", []) as Array).has("ordu_tengir"))
		var entry: String = str(card.get("entry", "")).to_lower()
		for invariant: String in [
			"three-stage", "day 107", "day 114/121", "separate ordel and steppe watersheds remain distinct",
			"no water pool or water allocation", "no automatic relationship change", "save schema v6"
		]:
			assert_true(entry.contains(invariant), "Archive entry must preserve %s." % invariant)
	assert_true(found, "The Sovereign Archive must expose The Weir and the Ford.")

	for character_id: String in ["talia_ordel", "jorin_vass", "cassander_ordel", "arslan_temur", "saran_temur", "tumar_bek"]:
		var character: Dictionary = Vault.characters_by_id.get(character_id, {}) as Dictionary
		assert_false(character.is_empty(), "The canonical character %s must exist." % character_id)
		assert_true((character.get("archiveRecordIds", []) as Array).has("ext_1074"), "Archive link must be present for %s." % character_id)
