extends GutTest
## Regression coverage for the player-contingent, multi-year Isolde–Maerwynn rivalry.

func test_rivalry_waits_for_the_prior_chain_then_resolves_five_costed_stages() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var offers: Array[Dictionary] = []
	var capture := func(dispatch: Dictionary) -> void:
		offers.append(dispatch.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)

	CampaignState.campaign_day = 35
	CampaignState.treasury_sm = 1000
	CampaignState.halvar_reckoning = CampaignState._default_halvar_reckoning_state()
	CampaignState.eighth_measure = CampaignState._default_eighth_measure_state()
	CampaignState.eighth_measure["stage"] = CampaignState.EIGHTH_MEASURE_STAGE_COUNT
	CampaignState.valedorn_rivalry = CampaignState._default_valedorn_rivalry_state()
	CampaignState.offer_valedorn_rivalry_dispatch()
	assert_eq(offers.size(), 0, "The rivalry must not begin before its earliest campaign day.")

	CampaignState.campaign_day = 36
	CampaignState.offer_valedorn_rivalry_dispatch()
	assert_eq(offers.size(), 0, "The Valedorn arc must wait until the seven-stage Day-15 reckoning is resolved.")

	CampaignState.halvar_reckoning["stage"] = 7
	CampaignState.halvar_reckoning["pending_stage"] = -1
	CampaignState.offer_valedorn_rivalry_dispatch()
	assert_eq(offers.size(), 1)
	var first: Dictionary = offers.pop_back()
	assert_eq(str(first.get("id", "")), "valedorn_rivalry_00")
	assert_eq((first.get("choices", []) as Array).size(), 3)
	assert_eq(CampaignState.speed, 0, "A political dispatch must smart-pause the campaign.")

	var pending_save: Dictionary = CampaignState.serialize_state()
	CampaignState.valedorn_rivalry = CampaignState._default_valedorn_rivalry_state()
	assert_true(CampaignState.deserialize_state(pending_save))
	assert_eq(int(CampaignState.valedorn_rivalry.get("pending_stage", -1)), 0, "The open decision must survive save/load.")
	CampaignState.offer_valedorn_rivalry_dispatch()
	assert_eq(offers.size(), 0, "An already-open dispatch must not duplicate on the same day.")

	var elector_count: int = CampaignState.electors_pledged
	var elector_records: Dictionary = CampaignState.elector_standings.duplicate(true)
	var relations: Dictionary = CampaignState.polity_relations.duplicate(true)
	var trust: Dictionary = CampaignState.character_trust.duplicate(true)
	var grain: int = CampaignState.winter_grain_t
	var banner: int = CampaignState.black_banner_active
	CampaignState.resolve_dispatch_choice((first.get("choices", []) as Array)[0] as Dictionary)
	assert_eq(CampaignState.treasury_sm, 930)
	assert_eq(int(CampaignState.valedorn_rivalry.get("stage", 0)), 1)
	assert_eq(int(CampaignState.valedorn_rivalry.get("next_offer_day", 0)), 306)
	var paid_once: int = CampaignState.treasury_sm
	CampaignState.resolve_dispatch_choice((first.get("choices", []) as Array)[0] as Dictionary)
	assert_eq(CampaignState.treasury_sm, paid_once, "A resolved stage cannot be charged twice.")

	var schedule: Array[Dictionary] = [
		{"day": 305, "expect_offer": false},
		{"day": 306, "expect_offer": true, "choice": 1, "id": "valedorn_rivalry_01", "text": "comparison was funded"},
		{"day": 576, "expect_offer": true, "choice": 1, "id": "valedorn_rivalry_02", "text": "published conversion register"},
		{"day": 846, "expect_offer": true, "choice": 0, "id": "valedorn_rivalry_03", "text": "one-time food convoy"},
		{"day": 1116, "expect_offer": true, "choice": 0, "id": "valedorn_rivalry_04", "text": "three relevant records"}
	]
	for scheduled: Dictionary in schedule:
		CampaignState.campaign_day = int(scheduled["day"])
		CampaignState.offer_valedorn_rivalry_dispatch()
		if not bool(scheduled["expect_offer"]):
			assert_eq(offers.size(), 0, "The next stage must respect its 270-day interval.")
			continue
		assert_eq(offers.size(), 1, "The next stage must be offered on its earliest scheduled day.")
		var dispatch: Dictionary = offers.pop_back()
		assert_eq(str(dispatch.get("id", "")), str(scheduled["id"]))
		var body: String = str(dispatch.get("body", "")).to_lower()
		assert_true(body.contains(str(scheduled["text"])), "Later dispatches must carry forward earlier obligations and findings.")
		if int(scheduled["day"]) == 1116:
			assert_true(body.contains("not three independent witnesses"))
			assert_true(body.contains("four of seven"))
		var choices: Array = dispatch.get("choices", []) as Array
		CampaignState.resolve_dispatch_choice(choices[int(scheduled["choice"])] as Dictionary)

	assert_eq(CampaignState.treasury_sm, 590, "Only the five selected costs (70 + 25 + 140 + 55 + 120 SM) are charged.")
	assert_eq(int(CampaignState.valedorn_rivalry.get("stage", 0)), 5)
	assert_eq(int(CampaignState.valedorn_rivalry.get("pending_stage", -1)), -1)
	assert_eq((CampaignState.valedorn_rivalry.get("choice_history", []) as Array).size(), 5)
	assert_eq((CampaignState.valedorn_rivalry.get("debt_ledger", []) as Array).size(), 5)
	assert_eq(CampaignState.electors_pledged, elector_count, "This story arc must not create or imply an Elector vote.")
	assert_eq(CampaignState.elector_standings, elector_records, "The claimants' political support remains unresolved.")
	assert_eq(CampaignState.polity_relations, relations, "Funding a record review is not a treaty or polity relationship change.")
	assert_eq(CampaignState.character_trust, trust, "Eldar's personal trust scores are not a proxy for the two claimants' rivalry.")
	assert_eq(CampaignState.winter_grain_t, grain, "No unreceived food or cargo is added to stores.")
	assert_eq(CampaignState.black_banner_active, banner, "The dispute does not create, transfer or remove troops.")
	assert_gte(CampaignState.SAVE_VERSION, 6, "The additive state must not force a save-version bump.")

	var final_save: Dictionary = CampaignState.serialize_state()
	CampaignState.valedorn_rivalry = CampaignState._default_valedorn_rivalry_state()
	assert_true(CampaignState.deserialize_state(final_save))
	assert_eq(int(CampaignState.valedorn_rivalry.get("stage", 0)), 5, "The resolved three-year arc survives save/load.")
	assert_eq((CampaignState.valedorn_rivalry.get("debt_ledger", []) as Array).size(), 5)

	var legacy_save: Dictionary = final_save.duplicate(true)
	legacy_save.erase("valedorn_rivalry")
	assert_true(CampaignState.deserialize_state(legacy_save), "An older v6 save without this optional state must still load.")
	assert_eq(int(CampaignState.valedorn_rivalry.get("stage", -1)), 0)
	assert_eq(int(CampaignState.valedorn_rivalry.get("next_offer_day", 0)), 36)

	var malformed_save: Dictionary = final_save.duplicate(true)
	malformed_save["valedorn_rivalry"] = {
		"stage": 99, "pending_stage": 99, "choice_history": [{"stage": 0, "day": 1, "choice_id": "invented_vote"}],
		"debt_ledger": [{"day": 1, "counterparty": "", "obligation": "invalid"}]
	}
	assert_true(CampaignState.deserialize_state(malformed_save))
	assert_eq(int(CampaignState.valedorn_rivalry.get("stage", 0)), 5, "Malformed stage values must be clamped.")
	assert_eq(int(CampaignState.valedorn_rivalry.get("pending_stage", -1)), -1)
	assert_eq((CampaignState.valedorn_rivalry.get("choice_history", []) as Array).size(), 0, "Unknown choice IDs cannot forge campaign history.")
	assert_eq((CampaignState.valedorn_rivalry.get("debt_ledger", []) as Array).size(), 0, "Malformed obligation records must be discarded.")

	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup), "Restore the live campaign state after the test.")


func test_story_archive_record_links_both_claimants_and_preserves_open_succession() -> void:
	var found: bool = false
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) != "ext_1060":
			continue
		found = true
		assert_eq(str(card.get("recordKind", "")), "campaign-story-architecture")
		assert_true((card.get("entityIds", []) as Array).has("isolde_valemont"))
		assert_true((card.get("entityIds", []) as Array).has("maerwynn_solmere"))
		assert_true((card.get("locationIds", []) as Array).has("valedorn_city"))
		var entry: String = (str(card.get("entry", "")) + " " + str(card.get("keys", ""))).to_lower()
		for required: String in ["four of seven", "1,600", "bridge account", "measure of salt", "unpaid oath", "widow's third", "three copies", "unresolved"]:
			assert_true(entry.contains(required), "The Archive record must preserve the rivalry's core story material: %s; loaded entry=%s" % [required, str(card.get("entry", ""))])
	assert_true(found, "The campaign rivalry must be discoverable in the in-game Archive.")

func test_claimant_parley_is_stage_aware_without_changing_relationship_state() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var isolde: Dictionary = Vault.characters_by_id.get("isolde_valemont", {}) as Dictionary
	var maerwynn: Dictionary = Vault.characters_by_id.get("maerwynn_solmere", {}) as Dictionary
	assert_false(isolde.is_empty())
	assert_false(maerwynn.is_empty())
	CampaignState.valedorn_rivalry = CampaignState._default_valedorn_rivalry_state()
	var trust_before: Dictionary = CampaignState.character_trust.duplicate(true)

	var isolde_opening: String = CampaignState.generate_offline_parley_reply(isolde, "Tell me about the elder-line claim", "valedorn_rivalry").to_lower()
	var maerwynn_opening: String = CampaignState.generate_offline_parley_reply(maerwynn, "Tell me about the elder-line claim", "valedorn_rivalry").to_lower()
	assert_eq(isolde_opening, CampaignState._valedorn_rivalry_parley_reply("isolde_valemont").to_lower(), "Isolde Court dialogue must route to the rivalry response; actual: %s" % isolde_opening)
	assert_eq(maerwynn_opening, CampaignState._valedorn_rivalry_parley_reply("maerwynn_solmere").to_lower(), "Maerwynn Court dialogue must route to the rivalry response; actual: %s" % maerwynn_opening)
	assert_true(isolde_opening.contains("four of seven"))
	assert_true(maerwynn_opening.contains("four of seven"))
	assert_true(maerwynn_opening.contains("examined"))

	CampaignState.valedorn_rivalry["stage"] = 3
	CampaignState.valedorn_rivalry["choice_history"] = [
		{"stage": 0, "day": 36, "choice_id": "bridge_audit"},
		{"stage": 1, "day": 306, "choice_id": "salt_conversion"},
		{"stage": 2, "day": 576, "choice_id": "oath_dependant_relief"}
	]
	var isolde_stage: String = CampaignState.generate_offline_parley_reply(isolde, "Explain the current contest", "valedorn_rivalry").to_lower()
	var maerwynn_stage: String = CampaignState.generate_offline_parley_reply(maerwynn, "Explain the current contest", "valedorn_rivalry").to_lower()
	assert_eq(isolde_stage, CampaignState._valedorn_rivalry_parley_reply("isolde_valemont").to_lower(), "Isolde stage response must track the current chapter; actual: %s" % isolde_stage)
	assert_eq(maerwynn_stage, CampaignState._valedorn_rivalry_parley_reply("maerwynn_solmere").to_lower(), "Maerwynn stage response must track the current chapter; actual: %s" % maerwynn_stage)
	assert_true(isolde_stage.contains("sworn household total is not a muster"))
	assert_true(maerwynn_stage.contains("disputed receipt"))
	assert_eq(CampaignState.character_trust, trust_before, "Political parley must not alter directed trust automatically.")
	assert_true(CampaignState.deserialize_state(backup))
