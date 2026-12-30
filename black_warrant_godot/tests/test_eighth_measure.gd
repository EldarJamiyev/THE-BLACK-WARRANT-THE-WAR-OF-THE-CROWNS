extends GutTest
## Regression coverage for Aliya and Serella's civil/archival Eighth Measure.

func test_eighth_measure_waits_for_halvar_and_records_real_reserve_outflow() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var offers: Array[Dictionary] = []
	var capture: Callable = func(dispatch: Dictionary) -> void:
		offers.append(dispatch.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)

	CampaignState.campaign_day = 32
	CampaignState.treasury_sm = 1000
	CampaignState.winter_grain_t = 100
	CampaignState.halvar_reckoning = CampaignState._default_halvar_reckoning_state()
	CampaignState.halvar_reckoning["stage"] = 6
	CampaignState.halvar_reckoning["pending_stage"] = -1
	CampaignState.eighth_measure = CampaignState._default_eighth_measure_state()
	CampaignState.offer_eighth_measure_dispatch()
	assert_eq(offers.size(), 0, "The civil/archival chain must wait for the seven-stage family reckoning.")

	CampaignState.campaign_day = 33
	CampaignState.halvar_reckoning["stage"] = 7
	CampaignState.offer_eighth_measure_dispatch()
	assert_eq(offers.size(), 1)
	var first: Dictionary = offers.pop_back()
	assert_eq(str(first.get("id", "")), "eighth_measure_00")
	assert_eq((first.get("choices", []) as Array).size(), 3)
	assert_eq(CampaignState.speed, 0, "The civil dispatch uses the existing smart-pause path.")

	var release: Dictionary = {}
	for choice_v: Variant in first.get("choices", []) as Array:
		var choice: Dictionary = choice_v as Dictionary
		if str(choice.get("eighth_measure_choice", "")) == "release_capped_eight":
			release = choice
	assert_false(release.is_empty(), "The capped relief choice is available while the shared reserve can cover it.")
	var grain_before: int = CampaignState.winter_grain_t
	CampaignState.resolve_dispatch_choice(release)
	assert_eq(CampaignState.winter_grain_t, grain_before - 8, "A real issue debits exactly eight tonnes from the shared reserve.")
	assert_eq(int(CampaignState.eighth_measure.get("released_tonnes", 0)), 8)
	assert_eq(str(CampaignState.eighth_measure.get("status", "")), "dispatched_unverified")
	var after_first: int = CampaignState.winter_grain_t
	CampaignState.resolve_dispatch_choice(release)
	assert_eq(CampaignState.winter_grain_t, after_first, "A stale stage-0 choice cannot debit the reserve twice.")
	assert_eq(int(CampaignState.eighth_measure.get("stage", 0)), 1)
	assert_eq(int(CampaignState.eighth_measure.get("next_offer_day", 0)), 35)

	var pending_save: Dictionary = CampaignState.serialize_state()
	CampaignState.eighth_measure = CampaignState._default_eighth_measure_state()
	assert_true(CampaignState.deserialize_state(pending_save))
	assert_eq(int(CampaignState.eighth_measure.get("pending_stage", -1)), -1)
	assert_eq(int(CampaignState.eighth_measure.get("released_tonnes", 0)), 8)
	CampaignState.campaign_day = 34
	CampaignState.offer_eighth_measure_dispatch()
	assert_eq(offers.size(), 0, "The follow-up must respect its two-day interval.")
	CampaignState.campaign_day = 35
	CampaignState.offer_eighth_measure_dispatch()
	assert_eq(offers.size(), 1)
	var followup: Dictionary = offers.pop_back()
	assert_eq(str(followup.get("id", "")), "eighth_measure_01")
	assert_true(str(followup.get("body", "")).to_lower().contains("dispatched, not delivered"))

	var pending_receipt: Dictionary = CampaignState.serialize_state()
	CampaignState.eighth_measure = CampaignState._default_eighth_measure_state()
	assert_true(CampaignState.deserialize_state(pending_receipt), "A pending second-stage decision survives save/load.")
	assert_eq(int(CampaignState.eighth_measure.get("pending_stage", -1)), 1)
	var receipt_choice: Dictionary = {}
	for choice_v: Variant in followup.get("choices", []) as Array:
		var choice: Dictionary = choice_v as Dictionary
		if str(choice.get("eighth_measure_choice", "")) == "fund_return_receipt":
			receipt_choice = choice
	assert_false(receipt_choice.is_empty())
	var treasury_before: int = CampaignState.treasury_sm
	CampaignState.resolve_dispatch_choice(receipt_choice)
	assert_eq(CampaignState.treasury_sm, treasury_before - 12)
	assert_eq(CampaignState.winter_grain_t, after_first, "A paper receipt does not add grain back to the central reserve.")
	assert_eq(str(CampaignState.eighth_measure.get("status", "")), "recipient_acknowledged")
	assert_eq(int(CampaignState.eighth_measure.get("released_tonnes", 0)), 8)
	assert_eq(int(CampaignState.eighth_measure.get("stage", 0)), 2)
	assert_eq((CampaignState.eighth_measure.get("choice_history", []) as Array).size(), 2)
	assert_gte(CampaignState.SAVE_VERSION, 6, "The additive story state does not bump the save schema.")

	var final_save: Dictionary = CampaignState.serialize_state()
	CampaignState.eighth_measure = CampaignState._default_eighth_measure_state()
	assert_true(CampaignState.deserialize_state(final_save))
	assert_eq(str(CampaignState.eighth_measure.get("status", "")), "recipient_acknowledged")
	assert_eq(int(CampaignState.eighth_measure.get("released_tonnes", 0)), 8)

	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup), "Restore live campaign state after the test.")


func test_recount_and_hold_branches_do_not_invent_grain_or_assign_blame() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var offers: Array[Dictionary] = []
	var capture: Callable = func(dispatch: Dictionary) -> void:
		offers.append(dispatch.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)
	CampaignState.campaign_day = 33
	CampaignState.treasury_sm = 1000
	CampaignState.winter_grain_t = 100
	CampaignState.halvar_reckoning = CampaignState._default_halvar_reckoning_state()
	CampaignState.halvar_reckoning["stage"] = 7
	CampaignState.eighth_measure = CampaignState._default_eighth_measure_state()
	var grain_before: int = CampaignState.winter_grain_t
	var treasury_before: int = CampaignState.treasury_sm

	CampaignState.offer_eighth_measure_dispatch()
	var first: Dictionary = offers.pop_back()
	var recount: Dictionary = {}
	for choice_v: Variant in first.get("choices", []) as Array:
		var choice: Dictionary = choice_v as Dictionary
		if str(choice.get("eighth_measure_choice", "")) == "commission_receiver_recount":
			recount = choice
	assert_false(recount.is_empty())
	CampaignState.resolve_dispatch_choice(recount)
	assert_eq(CampaignState.treasury_sm, treasury_before - 18)
	assert_eq(CampaignState.winter_grain_t, grain_before, "A witnessed recount does not create or consume grain.")
	assert_eq(str(CampaignState.eighth_measure.get("status", "")), "count_pending")

	CampaignState.campaign_day = 35
	CampaignState.offer_eighth_measure_dispatch()
	var followup: Dictionary = offers.pop_back()
	var close_count: Dictionary = {}
	for choice_v: Variant in followup.get("choices", []) as Array:
		var choice: Dictionary = choice_v as Dictionary
		if str(choice.get("eighth_measure_choice", "")) == "archive_count_no_release":
			close_count = choice
	assert_false(close_count.is_empty())
	CampaignState.resolve_dispatch_choice(close_count)
	assert_eq(CampaignState.winter_grain_t, grain_before)
	assert_eq(int(CampaignState.eighth_measure.get("released_tonnes", 0)), 0)
	assert_eq(str(CampaignState.eighth_measure.get("status", "")), "counted_no_release")
	assert_true(str(close_count.get("note", "")).to_lower().contains("unverified"))

	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup))
 

func test_eighth_measure_preserves_friendship_jurisdiction_and_old_save_compatibility() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var trust_before: Dictionary = CampaignState.character_trust.duplicate(true)
	var aliya: Dictionary = Vault.characters_by_id.get("aliya_jamiyeva", {}) as Dictionary
	var serella: Dictionary = Vault.characters_by_id.get("serella_garamov", {}) as Dictionary
	assert_false(aliya.is_empty())
	assert_false(serella.is_empty())

	CampaignState.eighth_measure = CampaignState._default_eighth_measure_state()
	CampaignState.eighth_measure["status"] = "dispatched_unverified"
	CampaignState.eighth_measure["released_tonnes"] = 8
	var aliya_reply: String = CampaignState.generate_offline_parley_reply(aliya, "Discuss the Eighth Measure", "eighth_measure").to_lower()
	var serella_reply: String = CampaignState.generate_offline_parley_reply(serella, "Discuss the Eighth Measure", "eighth_measure").to_lower()
	assert_true(aliya_reply.contains("capped civil order"))
	assert_true(serella_reply.contains("dispatched"))
	assert_true(serella_reply.contains("does not yet prove delivery"))
	assert_eq(CampaignState.character_trust, trust_before, "Professional disagreement never writes an automatic relationship penalty.")

	var legacy: Dictionary = CampaignState.serialize_state()
	legacy.erase("eighth_measure")
	legacy["campaign_day"] = 40
	assert_true(CampaignState.deserialize_state(legacy))
	assert_eq(int(CampaignState.eighth_measure.get("stage", -1)), 2, "Old saves past the new story's opening date must not be interrupted retroactively.")
	assert_eq(str(CampaignState.eighth_measure.get("status", "")), "legacy_migrated_not_retroactive")

	CampaignState.campaign_day = 33
	var current_opening_legacy: Dictionary = legacy.duplicate(true)
	current_opening_legacy["campaign_day"] = 1
	assert_true(CampaignState.deserialize_state(current_opening_legacy))
	assert_eq(int(CampaignState.eighth_measure.get("stage", -1)), 0, "A legacy save before the opening day receives the new chain normally.")
	assert_eq(int(CampaignState.eighth_measure.get("next_offer_day", 0)), 33)

	assert_true(CampaignState.deserialize_state(backup))

func test_archive_record_links_the_existing_friends_and_preserves_their_authority() -> void:
	var found: bool = false
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) != "ext_1072":
			continue
		found = true
		assert_eq(str(card.get("recordKind", "")), "campaign-story-architecture")
		assert_true((card.get("entityIds", []) as Array).has("aliya_jamiyeva"))
		assert_true((card.get("entityIds", []) as Array).has("serella_garamov"))
		assert_true((card.get("locationIds", []) as Array).has("blackthorne_keep"))
		var entry: String = (str(card.get("entry", "")) + " " + str(card.get("keys", ""))).to_lower()
		for required: String in ["standing regency writ", "dynastic register", "genuine friends", "8-tonne", "recipient acknowledgement", "save version remains 6"]:
			assert_true(entry.contains(required), "Archive record must preserve the canon boundary: %s" % required)
	assert_true(found, "The Eighth Measure must be discoverable from the in-game Sovereign Archive.")


func test_later_dispatch_chains_wait_for_the_eighth_measure_without_losing_their_offer() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var offers: Array[Dictionary] = []
	var capture: Callable = func(dispatch: Dictionary) -> void:
		offers.append(dispatch.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)
	CampaignState.halvar_reckoning = CampaignState._default_halvar_reckoning_state()
	CampaignState.halvar_reckoning["stage"] = 7
	CampaignState.halvar_reckoning["pending_stage"] = -1
	CampaignState.eighth_measure = CampaignState._default_eighth_measure_state()

	CampaignState.campaign_day = 36
	CampaignState.valedorn_rivalry = CampaignState._default_valedorn_rivalry_state()
	CampaignState.offer_valedorn_rivalry_dispatch()
	assert_eq(offers.size(), 0, "Valedorn must wait while the Eighth Measure is unresolved.")

	CampaignState.campaign_day = 60
	CampaignState.black_stair_rivalry = CampaignState._default_black_stair_rivalry_state()
	CampaignState.offer_black_stair_rivalry_dispatch()
	assert_eq(offers.size(), 0, "Black Stair must not overwrite the pending civil/archival decision.")

	CampaignState.campaign_day = 82
	CampaignState.four_ledgers_state = CampaignState._default_four_ledgers_state()
	CampaignState.player_location_id = "blackthorne_keep"
	CampaignState.offer_four_ledgers_dispatch()
	assert_eq(offers.size(), 0, "Four Ledgers must not overwrite the pending civil/archival decision.")

	CampaignState.eighth_measure["stage"] = 2
	CampaignState.eighth_measure["pending_stage"] = -1
	CampaignState.campaign_day = 36
	CampaignState.offer_valedorn_rivalry_dispatch()
	assert_eq(offers.size(), 1, "The existing Valedorn chain becomes eligible once the new decision is complete.")
	assert_eq(str(offers[0].get("id", "")), "valedorn_rivalry_00")

	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup))
