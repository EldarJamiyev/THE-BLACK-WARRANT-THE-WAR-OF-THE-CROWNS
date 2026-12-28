extends GutTest
## Regression coverage for the Darian–Eveline–Eldar Silver Thaw campaign arc.

func _prepare_clear_dispatch_channel() -> void:
	CampaignState.halvar_reckoning["pending_stage"] = -1
	CampaignState.eighth_measure["pending_stage"] = -1
	CampaignState.valedorn_rivalry["pending_stage"] = -1
	CampaignState.four_ledgers_state["pending_stage"] = -1
	CampaignState.black_stair_rivalry["pending_stage"] = -1
	CampaignState.sanctuary_cold_war["pending_stage"] = -1
	CampaignState.weir_ford_state["pending_stage"] = -1
	CampaignState.three_seal_crisis["pending_stage"] = -1

func _choice_for(dispatch: Dictionary, choice_id: String) -> Dictionary:
	for choice_v: Variant in dispatch.get("choices", []) as Array:
		var choice: Dictionary = choice_v as Dictionary
		if str(choice.get("silver_thaw_choice", "")) == choice_id:
			return choice
	return {}

func _capture_dispatches() -> Array[Dictionary]:
	var offers: Array[Dictionary] = []
	return offers

func test_three_stage_story_is_location_gated_bounded_and_save_compatible() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var offers: Array[Dictionary] = []
	var capture: Callable = func(dispatch: Dictionary) -> void:
		offers.append(dispatch.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)
	_prepare_clear_dispatch_channel()
	CampaignState.silver_thaw_state = CampaignState._default_silver_thaw_state()
	CampaignState.campaign_day = 17
	CampaignState.player_location_id = "blackthorne_keep"
	CampaignState.speed = 2
	var treasury_before: int = CampaignState.treasury_sm
	var grain_before: int = CampaignState.winter_grain_t
	var troops_before: int = CampaignState.black_banner_active
	var electors_before: Dictionary = CampaignState.elector_standings.duplicate(true)
	var pledges_before: int = CampaignState.electors_pledged
	var trust_before: Dictionary = CampaignState.character_trust.duplicate(true)
	var relations_before: Dictionary = CampaignState.polity_relations.duplicate(true)

	CampaignState.offer_silver_thaw_dispatch()
	assert_eq(offers.size(), 0, "The opening must not appear before Campaign Day 18.")
	CampaignState.campaign_day = 18
	CampaignState.player_location_id = "frostgate"
	CampaignState.offer_silver_thaw_dispatch()
	assert_eq(offers.size(), 0, "The opening belongs at Blackthorne Keep, not the Frostgate Citadel.")
	CampaignState.player_location_id = "blackthorne_keep"
	CampaignState.offer_silver_thaw_dispatch()
	assert_eq(offers.size(), 1)
	var first: Dictionary = offers.pop_back()
	assert_eq(str(first.get("id", "")), "silver_thaw_00")
	assert_eq((first.get("choices", []) as Array).size(), 3)
	assert_eq(CampaignState.speed, 0)
	var first_body: String = str(first.get("body", "")).to_lower()
	for required: String in ["silvercross", "wolfcross", "eighteen", "no elect", "no automatic"] :
		assert_true(first_body.contains(required), "The opening must preserve the established relationship and authority limits: %s" % required)
	var opening_choice: Dictionary = _choice_for(first, "eveline_reviews_own_letters")
	assert_false(opening_choice.is_empty())
	var injected_cost: Dictionary = opening_choice.duplicate(true)
	injected_cost["sm"] = -1
	assert_false(CampaignState._can_resolve_silver_thaw_choice(injected_cost), "The arc cannot invent a treasury cost.")
	var injected_vote: Dictionary = opening_choice.duplicate(true)
	injected_vote["elector"] = "veyrmark"
	assert_false(CampaignState._can_resolve_silver_thaw_choice(injected_vote), "Eveline cannot pledge Veyrmark's Elector office.")
	var injected_trust: Dictionary = opening_choice.duplicate(true)
	injected_trust["trust_character"] = "darian_garamov"
	injected_trust["trust_delta"] = 99
	assert_false(CampaignState._can_resolve_silver_thaw_choice(injected_trust), "The chain cannot modify relationship scores.")
	CampaignState.resolve_dispatch_choice(injected_cost)
	assert_eq(int(CampaignState.silver_thaw_state.get("stage", -1)), 0, "A forged choice must be rejected.")
	CampaignState.resolve_dispatch_choice(opening_choice)
	assert_eq(int(CampaignState.silver_thaw_state.get("stage", -1)), 1)
	assert_eq(str(CampaignState.silver_thaw_state.get("opening_choice", "")), "eveline_reviews_own_letters")
	assert_eq(int(CampaignState.silver_thaw_state.get("next_offer_day", 0)), 25)
	assert_eq((CampaignState.silver_thaw_state.get("choice_history", []) as Array).size(), 1)
	assert_eq(CampaignState.treasury_sm, treasury_before)
	assert_eq(CampaignState.winter_grain_t, grain_before)
	assert_eq(CampaignState.black_banner_active, troops_before)
	assert_eq(CampaignState.elector_standings, electors_before)
	assert_eq(CampaignState.electors_pledged, pledges_before)
	assert_eq(CampaignState.character_trust, trust_before)
	assert_eq(CampaignState.polity_relations, relations_before)

	var stage_one_save: Dictionary = CampaignState.serialize_state()
	CampaignState.silver_thaw_state = CampaignState._default_silver_thaw_state()
	assert_true(CampaignState.deserialize_state(stage_one_save))
	assert_eq(int(CampaignState.silver_thaw_state.get("stage", -1)), 1)
	assert_eq(str(CampaignState.silver_thaw_state.get("opening_choice", "")), "eveline_reviews_own_letters")
	assert_eq(int(CampaignState.silver_thaw_state.get("pending_stage", -1)), -1)

	CampaignState.campaign_day = 24
	CampaignState.player_location_id = "frostgate_outer_hall"
	CampaignState.offer_silver_thaw_dispatch()
	assert_eq(offers.size(), 0, "Stage two must wait seven full campaign days.")
	CampaignState.campaign_day = 25
	CampaignState.player_location_id = "blackthorne_keep"
	CampaignState.offer_silver_thaw_dispatch()
	assert_eq(offers.size(), 0, "The diplomatic corridor stage requires the external Outer Hall.")
	CampaignState.player_location_id = "frostgate_outer_hall"
	CampaignState.offer_silver_thaw_dispatch()
	assert_eq(offers.size(), 1)
	var second: Dictionary = offers.pop_back()
	assert_eq(str(second.get("id", "")), "silver_thaw_01")
	var second_body: String = str(second.get("body", "")).to_lower()
	for required: String in ["othric pell", "mirena vaust", "remain in valedorn", "elector", "closed frontier"]:
		assert_true(second_body.contains(required), "The corridor must preserve distinct roles and locations: %s" % required)
	var second_choice: Dictionary = _choice_for(second, "request_intelligence_provenance")
	assert_false(second_choice.is_empty())
	CampaignState.resolve_dispatch_choice(second_choice)
	assert_eq(int(CampaignState.silver_thaw_state.get("stage", -1)), 2)
	assert_eq(str(CampaignState.silver_thaw_state.get("corridor_choice", "")), "request_intelligence_provenance")
	assert_eq(int(CampaignState.silver_thaw_state.get("next_offer_day", 0)), 32)

	CampaignState.campaign_day = 32
	CampaignState.player_location_id = "blackthorne_keep"
	CampaignState.offer_silver_thaw_dispatch()
	assert_eq(offers.size(), 1)
	var third: Dictionary = offers.pop_back()
	assert_eq(str(third.get("id", "")), "silver_thaw_02")
	var third_body: String = str(third.get("body", "")).to_lower()
	for required: String in ["edric aldricson", "corvin garamov", "serella", "acknowledged natural son", "roland ashcombe"]:
		assert_true(third_body.contains(required), "The final stage must preserve distinct succession positions and past attack boundary: %s" % required)
	var draft_choice: Dictionary = _choice_for(third, "darien_writes_personal_reply")
	assert_false(draft_choice.is_empty())
	CampaignState.resolve_dispatch_choice(draft_choice)
	assert_eq(int(CampaignState.silver_thaw_state.get("stage", -1)), CampaignState.SILVER_THAW_STAGE_COUNT)
	assert_eq(str(CampaignState.silver_thaw_state.get("status", "")), "personal_reply_drafted_not_sent")
	assert_eq((CampaignState.silver_thaw_state.get("choice_history", []) as Array).size(), 3)
	assert_eq((CampaignState.silver_thaw_state.get("obligation_ledger", []) as Array).size(), 3)
	assert_eq(CampaignState.SAVE_VERSION, 6, "The additive arc must not require a save-schema bump.")
	assert_eq(CampaignState.treasury_sm, treasury_before)
	assert_eq(CampaignState.winter_grain_t, grain_before)
	assert_eq(CampaignState.black_banner_active, troops_before)
	assert_eq(CampaignState.elector_standings, electors_before)
	assert_eq(CampaignState.character_trust, trust_before)
	assert_eq(CampaignState.polity_relations, relations_before)

	var final_save: Dictionary = CampaignState.serialize_state()
	CampaignState.silver_thaw_state = CampaignState._default_silver_thaw_state()
	assert_true(CampaignState.deserialize_state(final_save))
	assert_eq(str(CampaignState.silver_thaw_state.get("final_choice", "")), "darien_writes_personal_reply")
	assert_eq(str(CampaignState.silver_thaw_state.get("status", "")), "personal_reply_drafted_not_sent")
	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup), "Restore the live state after the test.")
	CampaignState.speed = 0

func test_existing_pending_dispatch_and_legacy_save_are_respected() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var offers: Array[Dictionary] = []
	var capture: Callable = func(dispatch: Dictionary) -> void:
		offers.append(dispatch.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)
	_prepare_clear_dispatch_channel()
	CampaignState.silver_thaw_state = CampaignState._default_silver_thaw_state()
	CampaignState.campaign_day = 18
	CampaignState.player_location_id = "blackthorne_keep"
	CampaignState.weir_ford_state["pending_stage"] = 0
	CampaignState.offer_silver_thaw_dispatch()
	assert_eq(offers.size(), 0, "An existing pending story owns the shared dispatch channel.")
	CampaignState.weir_ford_state["pending_stage"] = -1
	CampaignState.offer_silver_thaw_dispatch()
	assert_eq(offers.size(), 1)
	CampaignState.dispatch_offered.disconnect(capture)

	var legacy: Dictionary = CampaignState.serialize_state()
	legacy.erase("silver_thaw_state")
	legacy["campaign_day"] = 60
	assert_true(CampaignState.deserialize_state(legacy))
	assert_eq(int(CampaignState.silver_thaw_state.get("stage", -1)), CampaignState.SILVER_THAW_STAGE_COUNT)
	assert_eq(str(CampaignState.silver_thaw_state.get("status", "")), "legacy_migrated_not_retroactive")
	CampaignState.offer_silver_thaw_dispatch()
	assert_eq(offers.size(), 1, "An older save already past Day 18 must not be interrupted.")
	var early_legacy: Dictionary = legacy.duplicate(true)
	early_legacy["campaign_day"] = 1
	assert_true(CampaignState.deserialize_state(early_legacy))
	assert_eq(int(CampaignState.silver_thaw_state.get("stage", -1)), 0)
	assert_eq(int(CampaignState.silver_thaw_state.get("next_offer_day", 0)), CampaignState.SILVER_THAW_FIRST_DAY)
	assert_true(CampaignState.deserialize_state(backup))
	CampaignState.speed = 0

func test_archive_and_character_dossiers_expose_the_story() -> void:
	var found: bool = false
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) != "ext_1076":
			continue
		found = true
		assert_eq(str(card.get("recordKind", "")), "campaign-story-architecture")
		for entity_id: String in ["eldar_garamov", "eveline_rosenthal", "darian_garamov", "aliya_jamiyeva", "serella_garamov", "mirena_vaust", "othric_pell", "edric_aldricson"]:
			assert_true((card.get("entityIds", []) as Array).has(entity_id))
		for location_id: String in ["blackthorne_keep", "frostgate_outer_hall", "silvercross"]:
			assert_true((card.get("locationIds", []) as Array).has(location_id))
		var entry: String = (str(card.get("entry", "")) + " " + str(card.get("keys", ""))).to_lower()
		for required: String in ["mutual", "not a current affair", "no automatic succession", "three-stage", "no relationship delta"]:
			assert_true(entry.contains(required), "Archive record must explain the canon and gameplay limits: %s" % required)
	assert_true(found, "The Silver Thaw must be discoverable in the in-game Archive.")
	var darian: Dictionary = Vault.characters_by_id.get("darian_garamov", {}) as Dictionary
	var eveline: Dictionary = Vault.characters_by_id.get("eveline_rosenthal", {}) as Dictionary
	assert_true((darian.get("archiveRecordIds", []) as Array).has("ext_1076"))
	assert_true((eveline.get("archiveRecordIds", []) as Array).has("ext_1076"))
