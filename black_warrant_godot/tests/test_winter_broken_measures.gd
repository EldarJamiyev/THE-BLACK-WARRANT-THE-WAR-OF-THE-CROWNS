extends GutTest
## Regression coverage for the eight-character Winter of Broken Measures campaign saga.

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
	CampaignState.silver_thaw_state = CampaignState._default_silver_thaw_state()
	CampaignState.silver_thaw_state["stage"] = CampaignState.SILVER_THAW_STAGE_COUNT
	CampaignState.silver_thaw_state["pending_stage"] = -1
	CampaignState.six_character_cycle = CampaignState._default_six_character_cycle_state()
	CampaignState.six_character_cycle["stage"] = CampaignState.SIX_CHARACTER_CYCLE_STAGE_COUNT
	CampaignState.six_character_cycle["pending_stage"] = -1

func _choice(dispatch: Dictionary, wanted: String) -> Dictionary:
	for item_v: Variant in dispatch.get("choices", []) as Array:
		var item: Dictionary = item_v as Dictionary
		if str(item.get("winter_broken_measures_choice", "")) == wanted:
			return item
	return {}

func test_five_stages_are_location_gated_ordered_and_resource_bounded() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var offers: Array[Dictionary] = []
	var capture: Callable = func(dispatch: Dictionary) -> void:
		offers.append(dispatch.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)
	_clear_shared_dispatches()
	CampaignState.winter_broken_measures = CampaignState._default_winter_broken_measures_state()
	CampaignState.campaign_day = 65
	CampaignState.player_location_id = "blackthorne_keep"
	var treasury_before: int = CampaignState.treasury_sm
	var grain_before: int = CampaignState.winter_grain_t
	var troops_before: int = CampaignState.black_banner_active
	var trust_before: Dictionary = CampaignState.character_trust.duplicate(true)
	var relations_before: Dictionary = CampaignState.polity_relations.duplicate(true)
	var pledges_before: int = CampaignState.electors_pledged

	CampaignState.offer_winter_broken_measures_dispatch()
	assert_eq(offers.size(), 0, "The saga must not start before Day 66.")
	CampaignState.campaign_day = 66
	CampaignState.player_location_id = "wolfcross"
	CampaignState.offer_winter_broken_measures_dispatch()
	assert_eq(offers.size(), 0, "The first stage requires the existing Blackthorne Keep location.")
	CampaignState.player_location_id = "blackthorne_keep"
	var saved_treasury: int = CampaignState.treasury_sm
	CampaignState.treasury_sm = 0
	var unfunded: Dictionary = CampaignState._build_winter_broken_measures_dispatch(0)
	assert_true(_choice(unfunded, "commission_forage_audit").is_empty(), "An unaffordable inspection must not be offered.")
	CampaignState.treasury_sm = saved_treasury
	CampaignState.six_character_cycle["stage"] = CampaignState.SIX_CHARACTER_CYCLE_STAGE_COUNT - 1
	CampaignState.offer_winter_broken_measures_dispatch()
	assert_eq(offers.size(), 0, "The saga waits for the six-stage Winter Ledger.")
	CampaignState.six_character_cycle["stage"] = CampaignState.SIX_CHARACTER_CYCLE_STAGE_COUNT
	CampaignState.offer_winter_broken_measures_dispatch()
	assert_eq(offers.size(), 1)
	var dispatch: Dictionary = offers.pop_back()
	assert_eq(str(dispatch.get("id", "")), "winter_broken_measures_00")
	assert_eq((dispatch.get("choices", []) as Array).size(), 3)
	assert_eq(CampaignState.speed, 0)

	var invalid: Dictionary = _choice(dispatch, "commission_forage_audit").duplicate(true)
	invalid["sm"] = -17
	assert_false(CampaignState._can_resolve_winter_broken_measures_choice(invalid), "The audit cost cannot be altered by a caller.")
	invalid = _choice(dispatch, "commission_forage_audit").duplicate(true)
	invalid["trust_character"] = "eldar_garamov"
	invalid["trust_delta"] = -5
	assert_false(CampaignState._can_resolve_winter_broken_measures_choice(invalid), "The arc cannot inject relationship changes.")
	CampaignState.resolve_dispatch_choice(invalid)
	assert_eq(CampaignState.treasury_sm, treasury_before, "Rejected payloads cannot debit the treasury.")
	CampaignState.resolve_dispatch_choice(_choice(dispatch, "commission_forage_audit"))
	assert_eq(CampaignState.treasury_sm, treasury_before - 16)
	assert_eq(int(CampaignState.winter_broken_measures.get("stage", -1)), 1)
	assert_eq(int(CampaignState.winter_broken_measures.get("next_offer_day", 0)), 71)

	CampaignState.campaign_day = 70
	CampaignState.player_location_id = "wolfcross"
	CampaignState.offer_winter_broken_measures_dispatch()
	assert_eq(offers.size(), 0, "The five-day interval is binding.")
	CampaignState.campaign_day = 71
	CampaignState.offer_winter_broken_measures_dispatch()
	assert_eq(offers.size(), 1, "The second stage is available at Wolfcross on or after Day 71.")
	dispatch = offers.pop_back()
	assert_eq(str(dispatch.get("id", "")), "winter_broken_measures_01")
	assert_true(str(dispatch.get("body", "")).contains("opened bale is suspect"))
	assert_false(_choice(dispatch, "preserve_tracks_no_pursuit").is_empty(), "The no-pursuit branch must remain available.")
	assert_false(_choice(dispatch, "request_brenna_consent").is_empty(), "Brenna's consent remains a separate choice.")
	CampaignState.resolve_dispatch_choice(_choice(dispatch, "commission_daylight_trace"))
	assert_eq(CampaignState.treasury_sm, treasury_before - 28)

	CampaignState.campaign_day = 76
	CampaignState.player_location_id = "frostgate_outer_hall"
	CampaignState.offer_winter_broken_measures_dispatch()
	assert_eq(offers.size(), 1)
	dispatch = offers.pop_back()
	assert_eq(str(dispatch.get("id", "")), "winter_broken_measures_02")
	assert_true(str(dispatch.get("body", "")).contains("paired daylight comparison records axle width"))
	CampaignState.resolve_dispatch_choice(_choice(dispatch, "fund_neutral_collation"))
	assert_eq(CampaignState.treasury_sm, treasury_before - 42)

	CampaignState.campaign_day = 81
	CampaignState.player_location_id = "whitebarrow"
	CampaignState.offer_winter_broken_measures_dispatch()
	assert_eq(offers.size(), 1)
	dispatch = offers.pop_back()
	assert_eq(str(dispatch.get("id", "")), "winter_broken_measures_03")
	assert_true(str(dispatch.get("body", "")).contains("copies agree on declared gross weight"))
	CampaignState.resolve_dispatch_choice(_choice(dispatch, "issue_capped_eight_tonnes"))
	assert_eq(CampaignState.winter_grain_t, grain_before - 8, "The capped relief load is debited once from the existing shared reserve.")
	assert_eq(int(CampaignState.winter_broken_measures.get("released_tonnes", 0)), 8)
	assert_eq(str(CampaignState.winter_broken_measures.get("status", "")), "restitution_dispatched_unreceived")

	CampaignState.campaign_day = 86
	CampaignState.player_location_id = "blackthorne_keep"
	CampaignState.offer_winter_broken_measures_dispatch()
	assert_eq(offers.size(), 1)
	dispatch = offers.pop_back()
	assert_eq(str(dispatch.get("id", "")), "winter_broken_measures_04")
	assert_true(str(dispatch.get("body", "")).contains("dispatched; no receiving acknowledgement"))
	CampaignState.resolve_dispatch_choice(_choice(dispatch, "request_lawful_rimegard_channel"))
	assert_eq(int(CampaignState.winter_broken_measures.get("stage", -1)), CampaignState.WINTER_BROKEN_MEASURES_STAGE_COUNT)
	assert_eq((CampaignState.winter_broken_measures.get("choice_history", []) as Array).size(), 5)
	assert_eq(int(CampaignState.winter_broken_measures.get("obligation_ledger", []).size()), 5)
	assert_eq(str(CampaignState.winter_broken_measures.get("status", "")), "lawful_witness_channel_requested")
	assert_eq(CampaignState.treasury_sm, treasury_before - 42, "Only the three funded decisions debit treasury.")
	assert_eq(CampaignState.winter_grain_t, grain_before - 8)
	assert_eq(CampaignState.black_banner_active, troops_before)
	assert_eq(CampaignState.character_trust, trust_before)
	assert_eq(CampaignState.polity_relations, relations_before)
	assert_eq(CampaignState.electors_pledged, pledges_before)
	assert_gte(CampaignState.SAVE_VERSION, 6)

	var saved: Dictionary = CampaignState.serialize_state()
	CampaignState.winter_broken_measures = CampaignState._default_winter_broken_measures_state()
	assert_true(CampaignState.deserialize_state(saved))
	assert_eq(int(CampaignState.winter_broken_measures.get("stage", -1)), CampaignState.WINTER_BROKEN_MEASURES_STAGE_COUNT)
	assert_eq(int(CampaignState.winter_broken_measures.get("released_tonnes", 0)), 8)
	assert_eq((CampaignState.winter_broken_measures.get("choice_history", []) as Array).size(), 5)
	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup))

func test_legacy_saves_do_not_receive_a_retroactive_story() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var legacy: Dictionary = backup.duplicate(true)
	legacy.erase("winter_broken_measures")
	legacy["campaign_day"] = 90
	assert_true(CampaignState.deserialize_state(legacy))
	assert_eq(int(CampaignState.winter_broken_measures.get("stage", -1)), CampaignState.WINTER_BROKEN_MEASURES_STAGE_COUNT)
	assert_eq(str(CampaignState.winter_broken_measures.get("status", "")), "legacy_migrated_not_retroactive")
	legacy["campaign_day"] = 1
	assert_true(CampaignState.deserialize_state(legacy))
	assert_eq(int(CampaignState.winter_broken_measures.get("stage", -1)), 0)
	assert_eq(int(CampaignState.winter_broken_measures.get("next_offer_day", 0)), CampaignState.WINTER_BROKEN_MEASURES_FIRST_DAY)
	assert_true(CampaignState.deserialize_state(backup))

func test_all_eight_characters_are_dossier_linked_and_have_distinct_parley() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var ids: Array[String] = [
		"bastian_harrow", "evelyne_marcell", "gareth_blackthorn", "halric_voss",
		"brenna_wolfwalker", "aldous_barrowman", "roland_ashcombe", "tristan_valehart"
	]
	for character_id: String in ids:
		var character: Dictionary = Vault.characters_by_id.get(character_id, {}) as Dictionary
		assert_false(character.is_empty(), "The character registry must include %s." % character_id)
		assert_true((character.get("archiveRecordIds", []) as Array).has("ext_1078"), "The dossier must link ext_1078 for %s." % character_id)
		var reply: String = CampaignState.generate_offline_parley_reply(character, "What is the Winter of Broken Measures?", "winter_broken_measures")
		assert_true(not reply.is_empty(), "A character-specific parley reply is required for %s." % character_id)
		assert_false(reply.contains("remains a question of evidence"), "The character must not fall through to the generic reply: %s." % character_id)

	var card_found: bool = false
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) == "ext_1078":
			card_found = true
			assert_eq((card.get("entityIds", []) as Array).size(), 8)
			assert_true((card.get("locationIds", []) as Array).has("whitebarrow"))
	assert_true(card_found, "The saga must be discoverable in the in-game Archive.")

	var rimegard: Dictionary = Vault.settlements_by_id.get("rimegard", {}) as Dictionary
	var wolfcross: Dictionary = Vault.settlements_by_id.get("wolfcross", {}) as Dictionary
	var whitebarrow: Dictionary = Vault.settlements_by_id.get("whitebarrow", {}) as Dictionary
	assert_true((rimegard.get("presentCharacters", []) as Array).has("bastian_harrow"))
	assert_true((wolfcross.get("presentCharacters", []) as Array).has("brenna_wolfwalker"))
	assert_true((whitebarrow.get("presentCharacters", []) as Array).has("aldous_barrowman"))
	assert_true(CampaignState.deserialize_state(backup))
