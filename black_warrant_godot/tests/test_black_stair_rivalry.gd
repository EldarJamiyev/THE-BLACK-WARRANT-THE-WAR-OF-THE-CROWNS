extends GutTest
## Regression coverage for the six-stage Mahir Qadren–Lucien Veyne Black Stair rivalry.

func test_black_stair_rivalry_waits_for_prior_dispatches_and_resolves_six_costed_stages() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var offers: Array[Dictionary] = []
	var capture := func(dispatch: Dictionary) -> void:
		offers.append(dispatch.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)

	CampaignState.campaign_day = 59
	CampaignState.treasury_sm = 1000
	CampaignState.winter_grain_t = 100
	CampaignState.halvar_reckoning = CampaignState._default_halvar_reckoning_state()
	CampaignState.eighth_measure = CampaignState._default_eighth_measure_state()
	CampaignState.eighth_measure["stage"] = CampaignState.EIGHTH_MEASURE_STAGE_COUNT
	CampaignState.valedorn_rivalry = CampaignState._default_valedorn_rivalry_state()
	CampaignState.four_ledgers_state["pending_stage"] = -1
	CampaignState.black_stair_rivalry = CampaignState._default_black_stair_rivalry_state()
	CampaignState.offer_black_stair_rivalry_dispatch()
	assert_eq(offers.size(), 0, "The Black Stair arc must not begin before Campaign Day 60.")

	CampaignState.campaign_day = 60
	CampaignState.halvar_reckoning["stage"] = 7
	CampaignState.halvar_reckoning["pending_stage"] = -1
	CampaignState.valedorn_rivalry["pending_stage"] = 0
	CampaignState.offer_black_stair_rivalry_dispatch()
	assert_eq(offers.size(), 0, "An open Valedorn dispatch retains priority and cannot be stacked.")
	CampaignState.valedorn_rivalry["pending_stage"] = -1
	CampaignState.four_ledgers_state["pending_stage"] = 0
	CampaignState.offer_black_stair_rivalry_dispatch()
	assert_eq(offers.size(), 0, "An open Four Ledgers dispatch retains priority.")
	CampaignState.four_ledgers_state["pending_stage"] = -1
	CampaignState.offer_black_stair_rivalry_dispatch()
	assert_eq(offers.size(), 1)
	var first: Dictionary = offers.pop_back()
	assert_eq(str(first.get("id", "")), "black_stair_rivalry_00")
	assert_eq((first.get("choices", []) as Array).size(), 3)
	assert_eq(CampaignState.speed, 0, "A campaign dispatch must smart-pause the simulation.")

	var pending_save: Dictionary = CampaignState.serialize_state()
	CampaignState.black_stair_rivalry = CampaignState._default_black_stair_rivalry_state()
	assert_true(CampaignState.deserialize_state(pending_save))
	assert_eq(int(CampaignState.black_stair_rivalry.get("pending_stage", -1)), 0, "The open decision must survive save/load.")
	CampaignState.offer_black_stair_rivalry_dispatch()
	assert_eq(offers.size(), 0, "An open dispatch cannot duplicate after reload on the same day.")

	var elector_count: int = CampaignState.electors_pledged
	var elector_records: Dictionary = CampaignState.elector_standings.duplicate(true)
	var relations: Dictionary = CampaignState.polity_relations.duplicate(true)
	var trust: Dictionary = CampaignState.character_trust.duplicate(true)
	var banner: int = CampaignState.black_banner_active
	var sworn: int = CampaignState.black_banner_sworn
	var wardens: int = CampaignState.domain_wardens
	var readiness: int = CampaignState.watch_station_readiness
	var troops: Array[Dictionary] = CampaignState.party_troops.duplicate(true)
	var initial_grain: int = CampaignState.winter_grain_t
	var selected: Array[String] = [
		"bridge_independent_audit",
		"access_civilian_relief",
		"grain_relief",
		"mentor_private_question",
		"human_plan_redesign",
		"gate_civilian_writ"
	]
	var expected_days: Array[int] = [60, 69, 78, 87, 96, 105]
	for stage: int in range(6):
		if stage > 0:
			CampaignState.campaign_day = expected_days[stage]
			CampaignState.offer_black_stair_rivalry_dispatch()
			assert_eq(offers.size(), 1, "Stage %d must be offered after its nine-day interval." % stage)
		var dispatch: Dictionary = first if stage == 0 else offers.pop_back()
		assert_eq(str(dispatch.get("id", "")), "black_stair_rivalry_%02d" % stage)
		var body: String = str(dispatch.get("body", "")).to_lower()
		if stage == 2:
			assert_true(body.contains("1,900 tonnes"))
			assert_true(body.contains("live recorded balance is 100 tonnes"))
		if stage == 4:
			assert_true(body.contains("civilian district"))
		var chosen: Dictionary = {}
		for choice_v: Variant in dispatch.get("choices", []) as Array:
			var candidate: Dictionary = choice_v as Dictionary
			if str(candidate.get("black_stair_rivalry_choice", "")) == selected[stage]:
				chosen = candidate
				break
		assert_false(chosen.is_empty(), "The intended branch must exist for stage %d." % stage)
		var before_sm: int = CampaignState.treasury_sm
		CampaignState.resolve_dispatch_choice(chosen)
		assert_eq(CampaignState.treasury_sm, before_sm + int(chosen.get("sm", 0)))
		assert_eq(int(CampaignState.black_stair_rivalry.get("stage", 0)), stage + 1)
		assert_eq(int(CampaignState.black_stair_rivalry.get("pending_stage", -1)), -1)
		var paid_once: int = CampaignState.treasury_sm
		CampaignState.resolve_dispatch_choice(chosen)
		assert_eq(CampaignState.treasury_sm, paid_once, "A resolved stage cannot be charged twice.")

	assert_eq(CampaignState.treasury_sm, 852, "Only the selected SM costs are charged.")
	assert_eq(CampaignState.winter_grain_t, initial_grain - 8, "Only the selected eight-tonne physical issue is deducted.")
	assert_eq(int(CampaignState.black_stair_rivalry.get("stage", 0)), 6)
	assert_eq(str(CampaignState.black_stair_rivalry.get("status", "")), "decision_recorded")
	assert_eq(int(CampaignState.black_stair_rivalry.get("next_offer_day", -1)), 0)
	assert_eq((CampaignState.black_stair_rivalry.get("choice_history", []) as Array).size(), 6)
	assert_eq((CampaignState.black_stair_rivalry.get("debt_ledger", []) as Array).size(), 6)
	assert_true(bool(CampaignState.black_stair_rivalry.get("mentor_disclosed", false)))

	assert_eq(CampaignState.electors_pledged, elector_count, "The rivalry must not imply an Elector vote.")
	assert_eq(CampaignState.elector_standings, elector_records, "Claimant standings cannot change.")
	assert_eq(CampaignState.polity_relations, relations, "No treaty or polity relation is created.")
	assert_eq(CampaignState.character_trust, trust, "The rivalry is not a relationship-score system.")
	assert_eq(CampaignState.black_banner_active, banner)
	assert_eq(CampaignState.black_banner_sworn, sworn)
	assert_eq(CampaignState.domain_wardens, wardens)
	assert_eq(CampaignState.watch_station_readiness, readiness)
	assert_eq(CampaignState.party_troops, troops, "The player's field party is not moved.")
	assert_eq(CampaignState.SAVE_VERSION, 6, "The additive story state must not force a save-version bump.")

	var final_save: Dictionary = CampaignState.serialize_state()
	CampaignState.black_stair_rivalry = CampaignState._default_black_stair_rivalry_state()
	assert_true(CampaignState.deserialize_state(final_save))
	assert_eq(int(CampaignState.black_stair_rivalry.get("stage", 0)), 6)
	assert_eq((CampaignState.black_stair_rivalry.get("debt_ledger", []) as Array).size(), 6)

	var legacy_save: Dictionary = final_save.duplicate(true)
	legacy_save.erase("black_stair_rivalry")
	assert_true(CampaignState.deserialize_state(legacy_save), "Existing v6 saves without this key must load.")
	assert_eq(int(CampaignState.black_stair_rivalry.get("stage", -1)), 0)
	assert_eq(int(CampaignState.black_stair_rivalry.get("next_offer_day", 0)), 60)

	var malformed_save: Dictionary = final_save.duplicate(true)
	malformed_save["black_stair_rivalry"] = {
		"stage": 99, "pending_stage": 99,
		"choice_history": [{"stage": 3, "day": 1, "choice_id": "invented_public_reveal"}],
		"debt_ledger": [{"day": 1, "counterparty": "", "obligation": "invalid"}]
	}
	assert_true(CampaignState.deserialize_state(malformed_save))
	assert_eq(int(CampaignState.black_stair_rivalry.get("stage", 0)), 6)
	assert_eq(int(CampaignState.black_stair_rivalry.get("pending_stage", -1)), -1)
	assert_eq((CampaignState.black_stair_rivalry.get("choice_history", []) as Array).size(), 0)
	assert_eq((CampaignState.black_stair_rivalry.get("debt_ledger", []) as Array).size(), 0)

	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup), "Restore the live campaign state after the test.")


func test_black_stair_archive_and_dialogue_preserve_private_mentorship() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var found: bool = false
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) == "ext_1071":
			found = true
			assert_true((card.get("entityIds", []) as Array).has("mahir_qadren"))
			assert_true((card.get("entityIds", []) as Array).has("lucien_veyne"))
			for location_id: String in ["greybridge", "frostgate", "ashen_stair", "blackthorne_keep"]:
				assert_true((card.get("locationIds", []) as Array).has(location_id))
	assert_true(found, "The Black Stair campaign must be discoverable in the in-game Archive.")

	var mahir: Dictionary = Vault.characters_by_id.get("mahir_qadren", {}) as Dictionary
	var lucien: Dictionary = Vault.characters_by_id.get("lucien_veyne", {}) as Dictionary
	assert_false(mahir.is_empty())
	assert_false(lucien.is_empty())
	CampaignState.black_stair_rivalry = CampaignState._default_black_stair_rivalry_state()
	var trust_before: Dictionary = CampaignState.character_trust.duplicate(true)
	var private_reply: String = CampaignState.generate_offline_parley_reply(lucien, "Discuss the Black Stair campaign", "black_stair_rivalry")
	assert_true(private_reply.to_lower().contains("private history"))
	assert_false(private_reply.contains("Vane Garamov"), "The private mentor is not revealed before the player asks.")
	var mahir_reply: String = CampaignState.generate_offline_parley_reply(mahir, "Discuss the Black Stair campaign", "black_stair_rivalry")
	assert_true(mahir_reply.to_lower().contains("calculations"))
	CampaignState.black_stair_rivalry["stage"] = 4
	CampaignState.black_stair_rivalry["pending_stage"] = 4
	CampaignState.black_stair_rivalry["mentor_disclosed"] = true
	var disclosed_reply: String = CampaignState.generate_offline_parley_reply(lucien, "Tell me about your legal education", "black_stair_rivalry")
	assert_true(disclosed_reply.contains("Vane Garamov"))
	assert_true(disclosed_reply.to_lower().contains("compact jurisprudence"))
	assert_eq(CampaignState.character_trust, trust_before)
	assert_true(CampaignState.deserialize_state(backup))


func test_black_stair_choice_validation_rejects_cost_forgery() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	CampaignState.campaign_day = 60
	CampaignState.treasury_sm = 1000
	CampaignState.winter_grain_t = 100
	CampaignState.eighth_measure = CampaignState._default_eighth_measure_state()
	CampaignState.eighth_measure["stage"] = CampaignState.EIGHTH_MEASURE_STAGE_COUNT
	CampaignState.halvar_reckoning["stage"] = 7
	CampaignState.halvar_reckoning["pending_stage"] = -1
	CampaignState.valedorn_rivalry["pending_stage"] = -1
	CampaignState.four_ledgers_state["pending_stage"] = -1
	CampaignState.black_stair_rivalry = CampaignState._default_black_stair_rivalry_state()
	CampaignState.offer_black_stair_rivalry_dispatch()
	var forged: Dictionary = {
		"black_stair_rivalry_stage": 0,
		"black_stair_rivalry_choice": "bridge_independent_audit",
		"sm": -45000, "required_sm": 45, "grain": 0, "required_grain": 0
	}
	var before_sm: int = CampaignState.treasury_sm
	CampaignState.resolve_dispatch_choice(forged)
	assert_eq(CampaignState.treasury_sm, before_sm, "A forged cost cannot spend more than the authored choice.")
	assert_eq(int(CampaignState.black_stair_rivalry.get("stage", 0)), 0)
	assert_eq(int(CampaignState.black_stair_rivalry.get("pending_stage", -1)), 0)
	assert_true(CampaignState.deserialize_state(backup))
