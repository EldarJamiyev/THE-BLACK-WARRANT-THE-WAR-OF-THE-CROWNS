extends GutTest
## Regression coverage for Aurelian IX and Halric Sorne's sanctuary cold-war chain.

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
	CampaignState.four_ledgers_state["pending_stage"] = -1
	CampaignState.black_stair_rivalry = CampaignState._default_black_stair_rivalry_state()
	CampaignState.black_stair_rivalry["pending_stage"] = -1

func test_three_stage_cold_war_is_player_contingent_and_save_compatible() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var offers: Array[Dictionary] = []
	var capture: Callable = func(dispatch: Dictionary) -> void:
		offers.append(dispatch.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)
	_prepare_clear_dispatch_channel()
	CampaignState.sanctuary_cold_war = CampaignState._default_sanctuary_cold_war_state()
	CampaignState.campaign_day = 115
	CampaignState.speed = 2
	var trust_before: Dictionary = CampaignState.character_trust.duplicate(true)
	var treasury_before: int = CampaignState.treasury_sm
	var grain_before: int = CampaignState.winter_grain_t
	var pledges_before: int = CampaignState.electors_pledged
	var location_before: String = CampaignState.player_location_id

	CampaignState.offer_sanctuary_cold_war_dispatch()
	assert_eq(offers.size(), 0, "The new chain must not open before its first eligible day.")
	CampaignState.campaign_day = 116
	CampaignState.offer_sanctuary_cold_war_dispatch()
	assert_eq(offers.size(), 1)
	var first: Dictionary = offers.pop_back()
	assert_eq(str(first.get("id", "")), "sanctuary_cold_war_00")
	assert_eq((first.get("choices", []) as Array).size(), 3)
	assert_eq(CampaignState.speed, 0, "The story uses the existing smart-pause dispatch path.")
	assert_true(str(first.get("body", "")).contains("not self-authenticating"))
	assert_true(str(first.get("body", "")).contains("not an order for armed seizure"))
	assert_true(str(first.get("body", "")).contains("finite overnight stores"))
	assert_true(str(first.get("body", "")).contains("two spellings of one settlement"))

	var charter_choice: Dictionary = {}
	for choice_v: Variant in first.get("choices", []) as Array:
		var choice: Dictionary = choice_v as Dictionary
		if str(choice.get("sanctuary_cold_war_choice", "")) == "request_sanctuary_charter":
			charter_choice = choice
	assert_false(charter_choice.is_empty())
	var injected_vote: Dictionary = charter_choice.duplicate(true)
	injected_vote["elector"] = "lumenhold"
	assert_false(CampaignState._can_resolve_sanctuary_cold_war_choice(injected_vote), "A sanctuary choice cannot smuggle an Elector pledge.")
	var injected_chain: Dictionary = charter_choice.duplicate(true)
	injected_chain["eighth_measure_stage"] = 0
	assert_false(CampaignState._can_resolve_sanctuary_cold_war_choice(injected_chain), "A sanctuary choice cannot resolve another story chain.")
	CampaignState.resolve_dispatch_choice(charter_choice)
	assert_eq(int(CampaignState.sanctuary_cold_war.get("stage", -1)), 1)
	assert_eq(str(CampaignState.sanctuary_cold_war.get("opening_choice", "")), "request_sanctuary_charter")
	assert_eq(int(CampaignState.sanctuary_cold_war.get("next_offer_day", 0)), 131)
	assert_eq(CampaignState.treasury_sm, treasury_before, "The story invents no silver cost.")
	assert_eq(CampaignState.winter_grain_t, grain_before, "The story creates or spends no grain.")
	assert_eq(CampaignState.electors_pledged, pledges_before, "Aurelian's private anger casts no Elector vote.")
	assert_eq(CampaignState.player_location_id, location_before, "The story teleports neither character nor player.")
	assert_eq(CampaignState.character_trust, trust_before, "No automatic relationship-score penalty is applied.")
	assert_eq((CampaignState.sanctuary_cold_war.get("obligation_ledger", []) as Array).size(), 1)
	CampaignState.resolve_dispatch_choice(charter_choice)
	assert_eq(int(CampaignState.sanctuary_cold_war.get("stage", -1)), 1, "A stale choice cannot advance the same stage twice.")

	CampaignState.campaign_day = 130
	CampaignState.offer_sanctuary_cold_war_dispatch()
	assert_eq(offers.size(), 0, "Courier correspondence cannot be offered before the minimum interval.")
	CampaignState.campaign_day = 131
	CampaignState.offer_sanctuary_cold_war_dispatch()
	assert_eq(offers.size(), 1)
	var second: Dictionary = offers.pop_back()
	assert_eq(str(second.get("id", "")), "sanctuary_cold_war_01")
	var question_body: String = str(second.get("body", "")).to_lower()
	assert_true(question_body.contains("where was god"))
	assert_true(question_body.contains("genuinely angry"))
	assert_true(question_body.contains("i did not claim to know"))

	var courtesy_choice: Dictionary = {}
	for choice_v: Variant in second.get("choices", []) as Array:
		var choice: Dictionary = choice_v as Dictionary
		if str(choice.get("sanctuary_cold_war_choice", "")) == "acknowledge_aurelian_grief":
			courtesy_choice = choice
	assert_false(courtesy_choice.is_empty())
	CampaignState.resolve_dispatch_choice(courtesy_choice)
	assert_eq(str(CampaignState.sanctuary_cold_war.get("status", "")), "personal_cold_war")
	assert_eq(int(CampaignState.sanctuary_cold_war.get("stage", -1)), 2)
	assert_eq(CampaignState.character_trust, trust_before, "Courtesy does not force reconciliation or alter relationship values.")

	var pending_save: Dictionary = CampaignState.serialize_state()
	CampaignState.sanctuary_cold_war = CampaignState._default_sanctuary_cold_war_state()
	assert_true(CampaignState.deserialize_state(pending_save))
	assert_eq(str(CampaignState.sanctuary_cold_war.get("intervention_choice", "")), "acknowledge_aurelian_grief")
	assert_eq(int(CampaignState.sanctuary_cold_war.get("pending_stage", -1)), -1)

	CampaignState.campaign_day = 145
	CampaignState.offer_sanctuary_cold_war_dispatch()
	assert_eq(offers.size(), 0)
	CampaignState.campaign_day = 146
	CampaignState.offer_sanctuary_cold_war_dispatch()
	assert_eq(offers.size(), 1)
	var third: Dictionary = offers.pop_back()
	assert_eq(str(third.get("id", "")), "sanctuary_cold_war_02")
	assert_true(str(third.get("body", "")).to_lower().contains("actual itineraries"))

	var invite_choice: Dictionary = {}
	for choice_v: Variant in third.get("choices", []) as Array:
		var choice: Dictionary = choice_v as Dictionary
		if str(choice.get("sanctuary_cold_war_choice", "")) == "invite_conditional_audience":
			invite_choice = choice
	assert_false(invite_choice.is_empty())
	CampaignState.resolve_dispatch_choice(invite_choice)
	assert_eq(int(CampaignState.sanctuary_cold_war.get("stage", -1)), CampaignState.SANCTUARY_COLD_WAR_STAGE_COUNT)
	assert_eq(str(CampaignState.sanctuary_cold_war.get("status", "")), "conditional_audience_pending")
	assert_eq((CampaignState.sanctuary_cold_war.get("choice_history", []) as Array).size(), 3)
	assert_eq((CampaignState.sanctuary_cold_war.get("obligation_ledger", []) as Array).size(), 3)
	assert_gte(CampaignState.SAVE_VERSION, 6, "The additive story does not bump the save schema.")
	assert_eq(CampaignState.character_trust, trust_before)
	assert_eq(CampaignState.electors_pledged, pledges_before)

	var aurelian: Dictionary = Vault.characters_by_id.get("aurelian_ix", {}) as Dictionary
	var halric: Dictionary = Vault.characters_by_id.get("halric_sorne", {}) as Dictionary
	assert_false(aurelian.is_empty())
	assert_false(halric.is_empty())
	var aurelian_reply: String = CampaignState.generate_offline_parley_reply(aurelian, "Discuss the sanctuary", "sanctuary_cold_war").to_lower()
	var halric_reply: String = CampaignState.generate_offline_parley_reply(halric, "Where was God?", "sanctuary_cold_war").to_lower()
	assert_true(aurelian_reply.contains("conditional invitation"))
	assert_true(aurelian_reply.contains("forgiveness by letter"))
	assert_true(halric_reply.contains("conversation is not a hearing"))

	var final_save: Dictionary = CampaignState.serialize_state()
	CampaignState.sanctuary_cold_war = CampaignState._default_sanctuary_cold_war_state()
	assert_true(CampaignState.deserialize_state(final_save))
	assert_eq(str(CampaignState.sanctuary_cold_war.get("status", "")), "conditional_audience_pending")
	assert_eq(str(CampaignState.sanctuary_cold_war.get("final_choice", "")), "invite_conditional_audience")

	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup), "Restore the live campaign state after the test.")

func test_pending_story_dispatch_and_legacy_saves_do_not_get_interrupted() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var offers: Array[Dictionary] = []
	var capture: Callable = func(dispatch: Dictionary) -> void:
		offers.append(dispatch.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)
	_prepare_clear_dispatch_channel()
	CampaignState.sanctuary_cold_war = CampaignState._default_sanctuary_cold_war_state()
	CampaignState.campaign_day = 116
	CampaignState.black_stair_rivalry["pending_stage"] = 0
	CampaignState.offer_sanctuary_cold_war_dispatch()
	assert_eq(offers.size(), 0, "The chain must not overwrite another pending dispatch.")
	CampaignState.black_stair_rivalry["pending_stage"] = -1

	var legacy: Dictionary = CampaignState.serialize_state()
	legacy.erase("sanctuary_cold_war")
	legacy["campaign_day"] = 160
	assert_true(CampaignState.deserialize_state(legacy))
	assert_eq(int(CampaignState.sanctuary_cold_war.get("stage", -1)), CampaignState.SANCTUARY_COLD_WAR_STAGE_COUNT)
	assert_eq(str(CampaignState.sanctuary_cold_war.get("status", "")), "legacy_migrated_not_retroactive")
	CampaignState.offer_sanctuary_cold_war_dispatch()
	assert_eq(offers.size(), 0, "A pre-feature save already past Day 116 is not interrupted retroactively.")

	var opening_legacy: Dictionary = legacy.duplicate(true)
	opening_legacy["campaign_day"] = 1
	assert_true(CampaignState.deserialize_state(opening_legacy))
	assert_eq(int(CampaignState.sanctuary_cold_war.get("stage", -1)), 0)
	assert_eq(int(CampaignState.sanctuary_cold_war.get("next_offer_day", 0)), CampaignState.SANCTUARY_COLD_WAR_FIRST_DAY)

	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup))

func test_archive_record_and_character_links_preserve_offices_and_story_boundaries() -> void:
	var found: bool = false
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) != "ext_1073":
			continue
		found = true
		assert_eq(str(card.get("recordKind", "")), "campaign-story-architecture")
		assert_true((card.get("entityIds", []) as Array).has("aurelian_ix"))
		assert_true((card.get("entityIds", []) as Array).has("halric_sorne"))
		assert_true((card.get("locationIds", []) as Array).has("frostgate_outer_hall"))
		var entry: String = (str(card.get("entry", "")) + " " + str(card.get("keys", ""))).to_lower()
		for required: String in ["three-stage", "where was god", "field names ledger", "no automatic relationship-score delta", "no elector vote", "not a domain-scale war"]:
			assert_true(entry.contains(required), "Archive record must preserve the story boundary: %s" % required)
	assert_true(found, "The in-game Sovereign Archive must expose the new relationship arc.")

	var aurelian: Dictionary = Vault.characters_by_id.get("aurelian_ix", {}) as Dictionary
	var halric: Dictionary = Vault.characters_by_id.get("halric_sorne", {}) as Dictionary
	assert_true((aurelian.get("archiveRecordIds", []) as Array).has("ext_1073"))
	assert_true((halric.get("archiveRecordIds", []) as Array).has("ext_1073"))
