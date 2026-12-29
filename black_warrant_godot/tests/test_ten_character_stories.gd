extends GutTest
## Ten location-gated character arcs using the existing campaign dispatch and v6 save paths.

func _reset_dispatches() -> void:
	CampaignState.halvar_reckoning["pending_stage"] = -1
	CampaignState.eighth_measure["pending_stage"] = -1
	CampaignState.valedorn_rivalry["pending_stage"] = -1
	CampaignState.four_ledgers_state = CampaignState._default_four_ledgers_state()
	CampaignState.four_ledgers_state["stage"] = CampaignState.FOUR_LEDGERS_STAGE_COUNT
	CampaignState.four_ledgers_state["pending_stage"] = -1
	CampaignState.four_ledgers_state["choice_history"] = [
		{"stage": 0, "day": 82, "choice_id": "manifest_hold"},
		{"stage": 1, "day": 88, "choice_id": "harbour_suspend_sailing"},
		{"stage": 2, "day": 95, "choice_id": "settlement_suspend_skeld"}
	]
	CampaignState.black_stair_rivalry["pending_stage"] = -1
	CampaignState.sanctuary_cold_war["pending_stage"] = -1
	CampaignState.weir_ford_state = CampaignState._default_weir_ford_state()
	CampaignState.weir_ford_state["stage"] = CampaignState.WEIR_FORD_STAGE_COUNT
	CampaignState.weir_ford_state["pending_stage"] = -1
	CampaignState.weir_ford_state["choice_history"] = [
		{"stage": 0, "day": 108, "choice_id": "river_preserve_schedule"},
		{"stage": 1, "day": 112, "choice_id": "ford_request_original_rolls"},
		{"stage": 2, "day": 116, "choice_id": "final_file_jurisdictional_reservation"}
	]
	CampaignState.three_seal_crisis["pending_stage"] = -1
	CampaignState.silver_thaw_state["pending_stage"] = -1
	CampaignState.six_character_cycle["pending_stage"] = -1
	CampaignState.winter_broken_measures["pending_stage"] = -1

func _location_for(arc_id: String, stage: int) -> String:
	match arc_id:
		"torvan_keld": return "rimegard"
		"alistair_penrose", "garrick_morn", "hugh_fenmere": return "blackthorne_keep"
		"edric_stoneward": return "greybridge" if stage == 1 else "blackthorne_keep"
		"caelia_varden": return "falcrest"
		"khasar_tegin": return "ordu_tengir"
		"dain_orrow": return "tiravel"
		"haakon_greywake": return "krakens_reach"
		"ilyan_serat": return "silvercross"
		"severan_korr": return "frostgate" if stage == 0 else "greybridge"
		"garran_veld": return "thornhall" if stage != 1 else "stags_leap"
		"malcolm_greymark": return "blackthorne_keep" if stage != 1 else "wolfcross"
		"gareth_blackthorn": return "blackthorne_keep"
		"roderic_vale": return "frostgate" if stage == 1 else "blackthorne_keep"
		"benedict_crownhall": return "blackthorne_keep"
		"oswin_fletcher": return "wolfcross" if stage == 1 else "blackthorne_keep"
		"brynn_calder": return "blackthorne_keep" if stage == 0 else ("frostgate" if stage == 1 else "greybridge")
		"hadran_keld": return "rimegard"
		"haldor_skarn": return "seawolf_cove"
		"causeway_price": return "grimwater" if stage == 0 else ("greybridge" if stage == 1 else "blackthorne_keep")
	return ""

func _arc_state(arc_id: String) -> Dictionary:
	var arcs: Dictionary = CampaignState.ten_character_story_state.get("arcs", {}) as Dictionary
	return arcs.get(arc_id, {}) as Dictionary

func _complete_all_character_arcs_except(only_arc_id: String) -> void:
	var arcs: Dictionary = CampaignState.ten_character_story_state.get("arcs", {}) as Dictionary
	for arc_id: String in CampaignState._ten_character_story_arc_ids():
		if arc_id == only_arc_id:
			continue
		var state: Dictionary = arcs.get(arc_id, {}) as Dictionary
		state["stage"] = 3
		state["next_offer_day"] = 0
		state["pending_stage"] = -1
		state["status"] = "complete"
		arcs[arc_id] = state
	CampaignState.ten_character_story_state["arcs"] = arcs

func test_three_champion_followups_require_their_existing_campaign_records() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var offers: Array[Dictionary] = []
	var capture: Callable = func(dispatch: Dictionary) -> void:
		offers.append(dispatch.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)
	_reset_dispatches()
	CampaignState.ten_character_story_state = CampaignState._default_ten_character_story_state()
	_complete_all_character_arcs_except("khasar_tegin")

	# Khasar: the Weir and Ford predecessor must be complete, then the player must reach Ordu-Tengir.
	CampaignState.campaign_day = 214
	CampaignState.player_location_id = "ordu_tengir"
	CampaignState.weir_ford_state["stage"] = CampaignState.WEIR_FORD_STAGE_COUNT - 1
	CampaignState.offer_ten_character_story_dispatch()
	assert_eq(offers.size(), 0, "Khasar's follow-up cannot duplicate the unfinished Weir and Ford chain.")
	CampaignState.weir_ford_state["stage"] = CampaignState.WEIR_FORD_STAGE_COUNT
	CampaignState.player_location_id = "blackthorne_keep"
	CampaignState.offer_ten_character_story_dispatch()
	assert_eq(offers.size(), 0, "Khasar's follow-up requires actual arrival at Ordu-Tengir.")
	CampaignState.player_location_id = "ordu_tengir"
	CampaignState.offer_ten_character_story_dispatch()
	assert_eq(offers.size(), 1)
	assert_eq(str(offers.pop_back().get("id", "")), "ten_character_story_khasar_tegin_00")

	# Dain: Four Ledgers must be complete; a manifest alone is not enough.
	CampaignState.ten_character_story_state = CampaignState._default_ten_character_story_state()
	_complete_all_character_arcs_except("dain_orrow")
	CampaignState.campaign_day = 218
	CampaignState.player_location_id = "tiravel"
	CampaignState.four_ledgers_state["stage"] = CampaignState.FOUR_LEDGERS_STAGE_COUNT - 1
	CampaignState.offer_ten_character_story_dispatch()
	assert_eq(offers.size(), 0, "Dain's follow-up cannot precede the existing Four Ledgers settlement.")
	CampaignState.four_ledgers_state["stage"] = CampaignState.FOUR_LEDGERS_STAGE_COUNT
	CampaignState.player_location_id = "blackthorne_keep"
	CampaignState.offer_ten_character_story_dispatch()
	assert_eq(offers.size(), 0, "Dain's follow-up requires arrival at Tiravel.")
	CampaignState.player_location_id = "tiravel"
	CampaignState.offer_ten_character_story_dispatch()
	assert_eq(offers.size(), 1)
	assert_eq(str(offers.pop_back().get("id", "")), "ten_character_story_dain_orrow_00")

	# Haakon: the same predecessor is required, but his stage belongs at Kraken's Reach.
	CampaignState.ten_character_story_state = CampaignState._default_ten_character_story_state()
	_complete_all_character_arcs_except("haakon_greywake")
	CampaignState.campaign_day = 222
	CampaignState.player_location_id = "krakens_reach"
	CampaignState.four_ledgers_state["stage"] = CampaignState.FOUR_LEDGERS_STAGE_COUNT - 1
	CampaignState.offer_ten_character_story_dispatch()
	assert_eq(offers.size(), 0, "Haakon's crew-account chain cannot duplicate the existing Four Ledgers claim.")
	CampaignState.four_ledgers_state["stage"] = CampaignState.FOUR_LEDGERS_STAGE_COUNT
	CampaignState.player_location_id = "krakens_reach"
	CampaignState.offer_ten_character_story_dispatch()
	assert_eq(offers.size(), 1)
	assert_eq(str(offers.pop_back().get("id", "")), "ten_character_story_haakon_greywake_00")
	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup))

func test_all_ten_arcs_complete_three_stages_and_preserve_global_invariants() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var offers: Array[Dictionary] = []
	var capture: Callable = func(dispatch: Dictionary) -> void:
		offers.append(dispatch.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)
	_reset_dispatches()
	CampaignState.ten_character_story_state = CampaignState._default_ten_character_story_state()
	CampaignState.campaign_day = 190
	CampaignState.speed = 2
	CampaignState.treasury_sm = 38500
	var treasury_before: int = CampaignState.treasury_sm
	var grain_before: int = CampaignState.winter_grain_t
	var troops_before: Array[Dictionary] = CampaignState.party_troops.duplicate(true)
	var trust_before: Dictionary = CampaignState.character_trust.duplicate(true)
	var relations_before: Dictionary = CampaignState.polity_relations.duplicate(true)
	var elector_before: Dictionary = CampaignState.elector_standings.duplicate(true)
	var pledges_before: int = CampaignState.electors_pledged
	var expected: Array[String] = ["torvan_keld", "alistair_penrose", "hugh_fenmere", "edric_stoneward", "garrick_morn", "caelia_varden", "khasar_tegin", "dain_orrow", "haakon_greywake", "ilyan_serat", "severan_korr", "garran_veld", "malcolm_greymark", "gareth_blackthorn", "roderic_vale", "benedict_crownhall", "oswin_fletcher", "brynn_calder", "hadran_keld", "haldor_skarn", "causeway_price"]
	var first_days: Dictionary = {
		"torvan_keld": 190, "alistair_penrose": 194, "hugh_fenmere": 198,
		"edric_stoneward": 202, "garrick_morn": 206, "caelia_varden": 210,
		"khasar_tegin": 214, "dain_orrow": 218, "haakon_greywake": 222, "ilyan_serat": 226,
		"severan_korr": 238, "garran_veld": 250, "malcolm_greymark": 262,
		"gareth_blackthorn": 274, "roderic_vale": 286, "benedict_crownhall": 298,
		"oswin_fletcher": 310, "brynn_calder": 322, "hadran_keld": 334, "haldor_skarn": 346, "causeway_price": 358
	}
	for arc_id: String in expected:
		for stage: int in range(3):
			CampaignState.campaign_day = maxi(CampaignState.campaign_day, int(first_days[arc_id]) + stage * 4)
			CampaignState.player_location_id = _location_for(arc_id, stage)
			CampaignState.offer_ten_character_story_dispatch()
			assert_eq(offers.size(), 1, "%s stage %d should be offered at its required location and day." % [arc_id, stage])
			var dispatch: Dictionary = offers.pop_back()
			assert_eq(str(dispatch.get("id", "")), "ten_character_story_%s_%02d" % [arc_id, stage])
			assert_eq((dispatch.get("choices", []) as Array).size(), 3)
			assert_eq(CampaignState.speed, 0, "The existing sovereign dispatch must smart-pause.")
			if arc_id == "khasar_tegin" and stage == 0:
				assert_true(str(dispatch.get("body", "")).contains("Weir and Ford"))
			if arc_id in ["dain_orrow", "haakon_greywake"] and stage == 0:
				assert_true(str(dispatch.get("body", "")).contains("Four Ledgers"))
			if stage > 0:
				var prior_history: Array = _arc_state(arc_id).get("choice_history", []) as Array
				var prior_record: Dictionary = prior_history[-1] as Dictionary
				assert_true(str(dispatch.get("body", "")).contains(str(prior_record.get("choice_id", ""))), "The next scene must carry the actual prior player choice forward.")
			var choices: Array = dispatch.get("choices", []) as Array
			var selected: Dictionary = choices[2] as Dictionary
			assert_true(CampaignState._can_resolve_ten_character_story_choice(selected))
			var forged: Dictionary = selected.duplicate(true)
			forged["grain"] = 1
			assert_false(CampaignState._can_resolve_ten_character_story_choice(forged), "A story choice cannot inject a grain effect.")
			forged = selected.duplicate(true)
			forged["elector"] = "goldmere"
			assert_false(CampaignState._can_resolve_ten_character_story_choice(forged), "A story choice cannot inject an Elector pledge.")
			if arc_id == "alistair_penrose" and stage == 0:
				var choices_copy: Array = CampaignState._build_ten_character_story_dispatch(arc_id, stage).get("choices", []) as Array
				var costed: Dictionary = choices_copy[1] as Dictionary
				var altered: Dictionary = costed.duplicate(true)
				altered["sm"] = 0
				altered["required_sm"] = 0
				assert_false(CampaignState._can_resolve_ten_character_story_choice(altered), "A funded-copy cost cannot be erased.")
			var pending_save: Dictionary = CampaignState.serialize_state()
			CampaignState.ten_character_story_state = CampaignState._default_ten_character_story_state()
			assert_true(CampaignState.deserialize_state(pending_save), "An open choice must survive save/load.")
			assert_eq(int(_arc_state(arc_id).get("pending_stage", -1)), stage)
			CampaignState.resolve_dispatch_choice(selected)
			assert_eq(int(_arc_state(arc_id).get("stage", -1)), stage + 1)
			assert_eq(int(_arc_state(arc_id).get("pending_stage", 99)), -1)
			var obligations: Array = _arc_state(arc_id).get("obligation_ledger", []) as Array
			assert_eq(obligations.size(), stage + 1)
			assert_eq(CampaignState.player_location_id, _location_for(arc_id, stage), "A story choice cannot move the player.")
			CampaignState.campaign_day += 4
	assert_eq(CampaignState.treasury_sm, treasury_before, "Only the no-cost branches were selected.")
	assert_eq(CampaignState.winter_grain_t, grain_before)
	assert_eq(CampaignState.party_troops, troops_before)
	assert_eq(CampaignState.character_trust, trust_before)
	assert_eq(CampaignState.polity_relations, relations_before)
	assert_eq(CampaignState.elector_standings, elector_before)
	assert_eq(CampaignState.electors_pledged, pledges_before)
	for arc_id: String in expected:
		assert_eq(int(_arc_state(arc_id).get("stage", -1)), 3)
		assert_eq(str(_arc_state(arc_id).get("status", "")), "complete")
		assert_eq((_arc_state(arc_id).get("choice_history", []) as Array).size(), 3)
	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup), "Restore the live campaign after test.")


func test_price_of_the_causeway_uses_existing_locations_and_preserves_authority_boundaries() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var offers: Array[Dictionary] = []
	var capture: Callable = func(dispatch: Dictionary) -> void:
		offers.append(dispatch.duplicate(true))
	_reset_dispatches()
	CampaignState.ten_character_story_state = CampaignState._default_ten_character_story_state()
	_complete_all_character_arcs_except("causeway_price")
	CampaignState.campaign_day = 358
	CampaignState.player_location_id = "grimwater"
	CampaignState.speed = 2
	var treasury_before: int = CampaignState.treasury_sm
	var grain_before: int = CampaignState.winter_grain_t
	var active_before: int = CampaignState.black_banner_active
	var troops_before: Array[Dictionary] = CampaignState.party_troops.duplicate(true)
	var trust_before: Dictionary = CampaignState.character_trust.duplicate(true)
	var relations_before: Dictionary = CampaignState.polity_relations.duplicate(true)
	CampaignState.dispatch_offered.connect(capture)
	CampaignState.offer_ten_character_story_dispatch()
	assert_eq(offers.size(), 1)
	var first: Dictionary = offers.pop_back()
	assert_eq(str(first.get("id", "")), "ten_character_story_causeway_price_00")
	assert_eq((first.get("choices", []) as Array).size(), 3)
	assert_true(str(first.get("body", "")).contains("Grimwater Causeway"))
	var first_choice: Dictionary = (first.get("choices", []) as Array)[1] as Dictionary
	assert_true(CampaignState._can_resolve_ten_character_story_choice(first_choice))
	CampaignState.resolve_dispatch_choice(first_choice)
	assert_eq(str(CampaignState.player_location_id), "grimwater")
	assert_eq(int(_arc_state("causeway_price").get("stage", -1)), 1)
	CampaignState.campaign_day = 362
	CampaignState.player_location_id = "greybridge"
	CampaignState.offer_ten_character_story_dispatch()
	assert_eq(offers.size(), 1)
	var second: Dictionary = offers.pop_back()
	assert_eq(str(second.get("id", "")), "ten_character_story_causeway_price_01")
	assert_true(str(second.get("body", "")).contains("not assumed to be the same convoy"))
	var second_choice: Dictionary = (second.get("choices", []) as Array)[2] as Dictionary
	CampaignState.resolve_dispatch_choice(second_choice)
	CampaignState.campaign_day = 366
	CampaignState.player_location_id = "blackthorne_keep"
	CampaignState.offer_ten_character_story_dispatch()
	assert_eq(offers.size(), 1)
	var third: Dictionary = offers.pop_back()
	assert_eq(str(third.get("id", "")), "ten_character_story_causeway_price_02")
	assert_true(str(third.get("body", "")).contains("Halric Sorne"))
	var third_choice: Dictionary = (third.get("choices", []) as Array)[1] as Dictionary
	CampaignState.resolve_dispatch_choice(third_choice)
	assert_eq(int(_arc_state("causeway_price").get("stage", -1)), 3)
	assert_eq(str(_arc_state("causeway_price").get("status", "")), "complete")
	assert_eq(CampaignState.treasury_sm, treasury_before)
	assert_eq(CampaignState.winter_grain_t, grain_before)
	assert_eq(CampaignState.black_banner_active, active_before)
	assert_eq(CampaignState.party_troops, troops_before)
	assert_eq(CampaignState.character_trust, trust_before)
	assert_eq(CampaignState.polity_relations, relations_before)
	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup))

func test_legacy_save_missing_new_state_is_not_backfilled_retroactively() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	CampaignState.campaign_day = 230
	var migrated: Dictionary = CampaignState._sanitize_ten_character_story_state(null)
	for arc_id: String in ["torvan_keld", "alistair_penrose", "hugh_fenmere", "edric_stoneward", "garrick_morn", "caelia_varden", "khasar_tegin", "dain_orrow", "haakon_greywake", "ilyan_serat"]:
		var arcs: Dictionary = migrated.get("arcs", {}) as Dictionary
		var state: Dictionary = arcs.get(arc_id, {}) as Dictionary
		assert_eq(int(state.get("stage", -1)), 3)
		assert_eq(str(state.get("status", "")), "legacy_migrated_not_retroactive")
	var new_arc_ids: Array[String] = ["severan_korr", "garran_veld", "malcolm_greymark", "gareth_blackthorn", "roderic_vale", "benedict_crownhall", "oswin_fletcher", "brynn_calder", "hadran_keld", "haldor_skarn", "causeway_price", "mirena_vaust", "edric_aldricson", "zahra_khalid", "albrecht_silvermint", "valric_thornwall", "oswin_ironholt", "cedric_ashbourne", "lysa_quill", "hakon_beacon", "seraphine_varkhan"]
	for arc_id: String in new_arc_ids:
		var new_state: Dictionary = (migrated.get("arcs", {}) as Dictionary).get(arc_id, {}) as Dictionary
		assert_eq(int(new_state.get("stage", -1)), 0, "A legacy save on Day 230 must not backfill a future arc.")
		assert_eq(str(new_state.get("status", "")), "not_started")
	assert_true(CampaignState.deserialize_state(backup))

func test_new_campaign_resets_ten_character_story_progress() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	CampaignState.ten_character_story_state = CampaignState._default_ten_character_story_state()
	var arcs: Dictionary = CampaignState.ten_character_story_state.get("arcs", {}) as Dictionary
	var torvan: Dictionary = arcs.get("torvan_keld", {}) as Dictionary
	torvan["stage"] = 2
	torvan["status"] = "active"
	arcs["torvan_keld"] = torvan
	CampaignState.ten_character_story_state["arcs"] = arcs
	CampaignState.start_new_campaign_mode(CampaignOriginPresets.MODE_CANONICAL, "garam")
	assert_eq(int(_arc_state("torvan_keld").get("stage", -1)), 0, "A new campaign cannot inherit a prior character-chain stage.")
	assert_eq(str(_arc_state("torvan_keld").get("status", "")), "not_started")
	assert_eq(int(_arc_state("ilyan_serat").get("stage", -1)), 0)
	assert_true(CampaignState.deserialize_state(backup), "Restore the saved campaign after testing new-campaign initialization.")

func test_sanitizer_rejects_stage_choices_resolved_too_close_together() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	CampaignState.campaign_day = 230
	var raw: Dictionary = CampaignState._default_ten_character_story_state()
	var arcs: Dictionary = raw.get("arcs", {}) as Dictionary
	var torvan: Dictionary = arcs.get("torvan_keld", {}) as Dictionary
	torvan["stage"] = 3
	torvan["choice_history"] = [
		{"stage": 0, "day": 190, "choice_id": "torvan_rider_only"},
		{"stage": 1, "day": 194, "choice_id": "torvan_stage_pack_load"},
		{"stage": 2, "day": 195, "choice_id": "torvan_sign_limited"}
	]
	arcs["torvan_keld"] = torvan
	raw["arcs"] = arcs
	var sanitized: Dictionary = CampaignState._sanitize_ten_character_story_state(raw)
	var safe_arcs: Dictionary = sanitized.get("arcs", {}) as Dictionary
	var safe_torvan: Dictionary = safe_arcs.get("torvan_keld", {}) as Dictionary
	assert_eq(int(safe_torvan.get("stage", -1)), 2, "A third decision cannot be accepted one day after the second.")
	assert_eq((safe_torvan.get("choice_history", []) as Array).size(), 2)
	assert_eq(str(safe_torvan.get("status", "")), "active")
	assert_true(CampaignState.deserialize_state(backup))
