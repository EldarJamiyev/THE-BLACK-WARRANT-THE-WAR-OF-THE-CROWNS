extends GutTest
## Regression coverage for the Thornwald–Veyrmark–Lumenhold Three-Seal Crisis.

func _prepare_clear_dispatch_channel() -> void:
	CampaignState.weir_ford_state["pending_stage"] = -1
	CampaignState.halvar_reckoning = CampaignState._default_halvar_reckoning_state()
	CampaignState.halvar_reckoning["stage"] = CampaignState.HALVAR_RECKONING_STAGE_COUNT
	CampaignState.halvar_reckoning["pending_stage"] = -1
	CampaignState.eighth_measure = CampaignState._default_eighth_measure_state()
	CampaignState.eighth_measure["stage"] = CampaignState.EIGHTH_MEASURE_STAGE_COUNT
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

func _choice_for(dispatch: Dictionary, choice_id: String) -> Dictionary:
	for choice_v: Variant in dispatch.get("choices", []) as Array:
		var choice: Dictionary = choice_v as Dictionary
		if str(choice.get("three_seal_crisis_choice", "")) == choice_id:
			return choice
	return {}

func test_three_stage_crisis_is_player_contingent_bounded_and_save_compatible() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var offers: Array[Dictionary] = []
	var capture: Callable = func(dispatch: Dictionary) -> void:
		offers.append(dispatch.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)
	_prepare_clear_dispatch_channel()
	CampaignState.three_seal_crisis = CampaignState._default_three_seal_crisis_state()
	CampaignState.campaign_day = 160
	CampaignState.speed = 2
	var trust_before: Dictionary = CampaignState.character_trust.duplicate(true)
	var relations_before: Dictionary = CampaignState.polity_relations.duplicate(true)
	var elector_records_before: Dictionary = CampaignState.elector_standings.duplicate(true)
	var pledges_before: int = CampaignState.electors_pledged
	var treasury_before: int = CampaignState.treasury_sm
	var grain_before: int = CampaignState.winter_grain_t
	var troops_before: int = CampaignState.black_banner_active
	var location_before: String = CampaignState.player_location_id

	CampaignState.offer_three_seal_crisis_dispatch()
	assert_eq(offers.size(), 0, "The crisis must not open before Day 161.")
	CampaignState.campaign_day = 161
	CampaignState.offer_three_seal_crisis_dispatch()
	assert_eq(offers.size(), 1)
	var first: Dictionary = offers.pop_back()
	assert_eq(str(first.get("id", "")), "three_seal_crisis_00")
	assert_eq((first.get("choices", []) as Array).size(), 3)
	assert_eq(CampaignState.speed, 0)
	var first_body: String = str(first.get("body", "")).to_lower()
	for required: String in ["unnamed, unarmed courier", "guest right", "safe-conduct", "sanctuary", "not the first garamov compact", "armed escort", "neither forgery nor joint endorsement is established"]:
		assert_true(first_body.contains(required), "Opening dispatch must preserve the key institutional limits: %s" % required)
	assert_true(first_body.contains("seven hearths"))
	assert_true(first_body.contains("crown of garam"))

	var preserve_choice: Dictionary = _choice_for(first, "preserve_separate_instruments")
	assert_false(preserve_choice.is_empty())
	var forged_vote: Dictionary = preserve_choice.duplicate(true)
	forged_vote["elector"] = "lumenhold"
	assert_false(CampaignState._can_resolve_three_seal_crisis_choice(forged_vote), "The chain cannot smuggle an Elector vote.")
	var injected_cost: Dictionary = preserve_choice.duplicate(true)
	injected_cost["sm"] = -1
	assert_false(CampaignState._can_resolve_three_seal_crisis_choice(injected_cost), "The chain cannot spend unapproved silver.")
	var injected_relationship: Dictionary = preserve_choice.duplicate(true)
	injected_relationship["trust_character"] = "aurelian_ix"
	injected_relationship["trust_delta"] = -20
	assert_false(CampaignState._can_resolve_three_seal_crisis_choice(injected_relationship), "The chain cannot alter a relationship score.")
	var injected_route: Dictionary = preserve_choice.duplicate(true)
	injected_route["route_id"] = "invented_safe_route"
	assert_false(CampaignState._can_resolve_three_seal_crisis_choice(injected_route), "The chain cannot create a passage route.")

	CampaignState.resolve_dispatch_choice(preserve_choice)
	assert_eq(int(CampaignState.three_seal_crisis.get("stage", -1)), 1)
	assert_eq(str(CampaignState.three_seal_crisis.get("opening_choice", "")), "preserve_separate_instruments")
	assert_eq(int(CampaignState.three_seal_crisis.get("next_offer_day", 0)), 175)
	assert_eq((CampaignState.three_seal_crisis.get("obligation_ledger", []) as Array).size(), 1)
	assert_eq(CampaignState.character_trust, trust_before)
	assert_eq(CampaignState.polity_relations, relations_before)
	assert_eq(CampaignState.elector_standings, elector_records_before)
	assert_eq(CampaignState.electors_pledged, pledges_before)
	assert_eq(CampaignState.treasury_sm, treasury_before)
	assert_eq(CampaignState.winter_grain_t, grain_before)
	assert_eq(CampaignState.black_banner_active, troops_before)
	assert_eq(CampaignState.player_location_id, location_before)
	CampaignState.resolve_dispatch_choice(preserve_choice)
	assert_eq(int(CampaignState.three_seal_crisis.get("stage", -1)), 1, "A stale choice cannot resolve the same stage twice.")

	CampaignState.campaign_day = 174
	CampaignState.offer_three_seal_crisis_dispatch()
	assert_eq(offers.size(), 0, "The second dispatch must wait fourteen full days.")
	CampaignState.campaign_day = 175
	CampaignState.offer_three_seal_crisis_dispatch()
	assert_eq(offers.size(), 1)
	var second: Dictionary = offers.pop_back()
	assert_eq(str(second.get("id", "")), "three_seal_crisis_01")
	var second_body: String = str(second.get("body", "")).to_lower()
	for required: String in ["ordinary courier", "does not place the armed escort", "cannot compel a foreign gate", "does not authenticate the packet", "not proof of forgery"]:
		assert_true(second_body.contains(required), "The second dispatch must preserve separate authority: %s" % required)
	var cross_check: Dictionary = _choice_for(second, "request_witnessed_cross_check")
	assert_false(cross_check.is_empty())
	CampaignState.resolve_dispatch_choice(cross_check)
	assert_eq(int(CampaignState.three_seal_crisis.get("stage", -1)), 2)
	assert_eq(str(CampaignState.three_seal_crisis.get("status", "")), "witnessed_comparison_ordered")
	assert_eq(int(CampaignState.three_seal_crisis.get("next_offer_day", 0)), 189)

	var pending_save: Dictionary = CampaignState.serialize_state()
	CampaignState.three_seal_crisis = CampaignState._default_three_seal_crisis_state()
	assert_true(CampaignState.deserialize_state(pending_save))
	assert_eq(int(CampaignState.three_seal_crisis.get("stage", -1)), 2)
	assert_eq(str(CampaignState.three_seal_crisis.get("scope_choice", "")), "request_witnessed_cross_check")
	assert_eq(int(CampaignState.three_seal_crisis.get("pending_stage", -1)), -1)

	CampaignState.campaign_day = 188
	CampaignState.offer_three_seal_crisis_dispatch()
	assert_eq(offers.size(), 0)
	CampaignState.campaign_day = 189
	CampaignState.offer_three_seal_crisis_dispatch()
	assert_eq(offers.size(), 1)
	var third: Dictionary = offers.pop_back()
	assert_eq(str(third.get("id", "")), "three_seal_crisis_02")
	var third_body: String = str(third.get("body", "")).to_lower()
	assert_true(third_body.contains("no common instrument"))
	assert_true(third_body.contains("bearer's intent"))
	assert_true(third_body.contains("cannot create a route"))
	var final_choice: Dictionary = _choice_for(third, "publish_separate_limits")
	assert_false(final_choice.is_empty())
	CampaignState.resolve_dispatch_choice(final_choice)
	assert_eq(int(CampaignState.three_seal_crisis.get("stage", -1)), CampaignState.THREE_SEAL_CRISIS_STAGE_COUNT)
	assert_eq(str(CampaignState.three_seal_crisis.get("status", "")), "public_scope_recorded")
	assert_eq((CampaignState.three_seal_crisis.get("choice_history", []) as Array).size(), 3)
	assert_eq((CampaignState.three_seal_crisis.get("obligation_ledger", []) as Array).size(), 3)
	assert_gte(CampaignState.SAVE_VERSION, 6)
	assert_eq(CampaignState.character_trust, trust_before)
	assert_eq(CampaignState.electors_pledged, pledges_before)
	assert_eq(CampaignState.treasury_sm, treasury_before)
	assert_eq(CampaignState.winter_grain_t, grain_before)
	assert_eq(CampaignState.black_banner_active, troops_before)

	var maelin: Dictionary = Vault.characters_by_id.get("maelin_thornhart", {}) as Dictionary
	var othmar: Dictionary = Vault.characters_by_id.get("othmar_veyrmark", {}) as Dictionary
	var aurelian: Dictionary = Vault.characters_by_id.get("aurelian_ix", {}) as Dictionary
	assert_false(maelin.is_empty())
	assert_false(othmar.is_empty())
	assert_false(aurelian.is_empty())
	var maelin_reply: String = CampaignState.generate_offline_parley_reply(maelin, "Discuss the Three-Seal Crisis", "three_seal_crisis").to_lower()
	var othmar_reply: String = CampaignState.generate_offline_parley_reply(othmar, "Discuss the Three-Seal Crisis", "three_seal_crisis").to_lower()
	var aurelian_reply: String = CampaignState.generate_offline_parley_reply(aurelian, "Discuss the Three-Seal Crisis", "three_seal_crisis").to_lower()
	assert_true(maelin_reply.contains("guest right"))
	assert_true(othmar_reply.contains("neutrality"))
	assert_true(aurelian_reply.contains("sanctuary"))

	var final_save: Dictionary = CampaignState.serialize_state()
	CampaignState.three_seal_crisis = CampaignState._default_three_seal_crisis_state()
	assert_true(CampaignState.deserialize_state(final_save))
	assert_eq(str(CampaignState.three_seal_crisis.get("status", "")), "public_scope_recorded")
	assert_eq(str(CampaignState.three_seal_crisis.get("final_choice", "")), "publish_separate_limits")
	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup), "Restore the live state after the test.")

func test_legacy_saves_and_open_predecessor_do_not_get_interrupted() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var offers: Array[Dictionary] = []
	var capture: Callable = func(dispatch: Dictionary) -> void:
		offers.append(dispatch.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)
	_prepare_clear_dispatch_channel()
	CampaignState.three_seal_crisis = CampaignState._default_three_seal_crisis_state()
	CampaignState.campaign_day = 161
	CampaignState.sanctuary_cold_war["stage"] = CampaignState.SANCTUARY_COLD_WAR_STAGE_COUNT - 1
	CampaignState.offer_three_seal_crisis_dispatch()
	assert_eq(offers.size(), 0, "The preceding sanctuary chain must finish first.")
	CampaignState.sanctuary_cold_war["stage"] = CampaignState.SANCTUARY_COLD_WAR_STAGE_COUNT
	CampaignState.black_stair_rivalry["pending_stage"] = 0
	CampaignState.offer_three_seal_crisis_dispatch()
	assert_eq(offers.size(), 0, "An existing pending dispatch retains the shared modal.")
	CampaignState.black_stair_rivalry["pending_stage"] = -1
	CampaignState.weir_ford_state["pending_stage"] = 1
	CampaignState.offer_three_seal_crisis_dispatch()
	assert_eq(offers.size(), 0, "A pending Weir and Ford dispatch retains the shared modal.")
	CampaignState.weir_ford_state["pending_stage"] = -1

	var legacy: Dictionary = CampaignState.serialize_state()
	legacy.erase("three_seal_crisis")
	legacy["campaign_day"] = 190
	assert_true(CampaignState.deserialize_state(legacy))
	assert_eq(int(CampaignState.three_seal_crisis.get("stage", -1)), CampaignState.THREE_SEAL_CRISIS_STAGE_COUNT)
	assert_eq(str(CampaignState.three_seal_crisis.get("status", "")), "legacy_migrated_not_retroactive")
	CampaignState.offer_three_seal_crisis_dispatch()
	assert_eq(offers.size(), 0, "A pre-feature save already past Day 161 is not interrupted retroactively.")

	var early_legacy: Dictionary = legacy.duplicate(true)
	early_legacy["campaign_day"] = 1
	assert_true(CampaignState.deserialize_state(early_legacy))
	assert_eq(int(CampaignState.three_seal_crisis.get("stage", -1)), 0)
	assert_eq(int(CampaignState.three_seal_crisis.get("next_offer_day", 0)), CampaignState.THREE_SEAL_CRISIS_FIRST_DAY)
	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup))

func test_archive_record_links_three_existing_rulers_and_locations() -> void:
	var found: bool = false
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) != "ext_1075":
			continue
		found = true
		assert_eq(str(card.get("recordKind", "")), "campaign-story-architecture")
		for entity_id: String in ["maelin_thornhart", "othmar_veyrmark", "aurelian_ix"]:
			assert_true((card.get("entityIds", []) as Array).has(entity_id))
		for location_id: String in ["thornhall", "silvercross", "lumenhold"]:
			assert_true((card.get("locationIds", []) as Array).has(location_id))
		var entry: String = (str(card.get("entry", "")) + " " + str(card.get("keys", ""))).to_lower()
		for required: String in ["campaign day 161", "guest right", "safe-conduct", "sanctuary", "not the first garamov compact", "no new polity"]:
			assert_true(entry.contains(required), "Archive entry must retain the core scope: %s" % required)
	assert_true(found, "The Three-Seal Crisis must be discoverable in the in-game Archive.")

