extends GutTest
## Regression coverage for the location-gated, save-compatible War of the Four Ledgers.

func _find_goldmere_convoy() -> Dictionary:
	for party: Dictionary in CampaignState.party_manager.parties:
		if str(party.get("id", "")) == "caravan_goldmere_grain":
			return party
	return {}

func test_three_stage_chain_respects_time_location_cost_and_physical_receipt() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var offers: Array[Dictionary] = []
	var capture := func(dispatch: Dictionary) -> void:
		offers.append(dispatch.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)

	CampaignState.campaign_day = 81
	CampaignState.player_location_id = "blackthorne_keep"
	CampaignState.treasury_sm = 1000
	CampaignState.winter_grain_t = 1900
	CampaignState.black_banner_active = 200
	CampaignState.electors_pledged = 1
	CampaignState.four_ledgers_state = CampaignState._default_four_ledgers_state()
	CampaignState.eighth_measure = CampaignState._default_eighth_measure_state()
	CampaignState.eighth_measure["stage"] = CampaignState.EIGHTH_MEASURE_STAGE_COUNT
	CampaignState._apply_four_ledgers_route_flow()
	var convoy_party: Dictionary = _find_goldmere_convoy()
	assert_false(convoy_party.is_empty(), "The existing Goldmere grain convoy must remain in the living world-party simulation.")
	assert_true(absf(float(convoy_party.get("speed", 0.0)) - 0.065 * 0.35) < 0.0001)
	CampaignState.halvar_reckoning["pending_stage"] = -1
	CampaignState.valedorn_rivalry["pending_stage"] = -1
	CampaignState.offer_four_ledgers_dispatch()
	assert_eq(offers.size(), 0, "The manifest cannot be offered before Day 82.")

	CampaignState.campaign_day = 82
	CampaignState.offer_four_ledgers_dispatch()
	assert_eq(offers.size(), 1)
	var manifest: Dictionary = offers.pop_back()
	assert_eq(str(manifest.get("id", "")), "four_ledgers_00")
	assert_eq((manifest.get("choices", []) as Array).size(), 3)
	var manifest_body: String = str(manifest.get("body", ""))
	assert_true(manifest_body.contains("640 tonnes"))
	assert_true(manifest_body.contains("35–45 percent"))
	assert_true(manifest_body.contains("2,000–3,100 tonnes"))
	assert_true(manifest_body.contains("20.6–32 percent"))
	assert_true(manifest_body.contains("five years and seven months"))
	assert_true(manifest_body.contains("High Pass and the Deep Keel"))
	assert_true(manifest_body.to_lower().contains("hundreds of avarrans and hundreds of skelders"))
	assert_true(manifest_body.contains("Aldric"))
	assert_true(manifest_body.contains("Peace"))
	assert_true(manifest_body.contains("Ordel's River Ledger"))
	assert_true(manifest_body.contains("Dain Orrow"), "Dain contributes attributed sounding evidence without river-office authority.")
	assert_true(manifest_body.contains("Skeld's Convoy Tonnage Ledger"))
	assert_eq(int(CampaignState.four_ledgers_state.get("pending_stage", -1)), 0)

	var pending_save: Dictionary = CampaignState.serialize_state()
	CampaignState.four_ledgers_state = CampaignState._default_four_ledgers_state()
	assert_true(CampaignState.deserialize_state(pending_save))
	assert_eq(int(CampaignState.four_ledgers_state.get("pending_stage", -1)), 0)
	convoy_party = _find_goldmere_convoy()
	assert_false(convoy_party.is_empty(), "The loaded campaign must restore the existing convoy record.")
	CampaignState.offer_four_ledgers_dispatch()
	assert_eq(offers.size(), 0, "A pending dispatch must not duplicate after save/load.")

	var initial_grain: int = CampaignState.winter_grain_t
	var first_choice: Dictionary = (manifest.get("choices", []) as Array)[0] as Dictionary
	var forged_choice: Dictionary = first_choice.duplicate(true)
	forged_choice["required_sm"] = 0
	forged_choice["sm"] = 0
	CampaignState.resolve_dispatch_choice(forged_choice)
	assert_eq(CampaignState.treasury_sm, 1000, "A caller cannot falsify a branch cost.")
	assert_eq(int(CampaignState.four_ledgers_state.get("stage", -1)), 0, "A forged choice cannot advance the stage.")
	CampaignState.resolve_dispatch_choice(first_choice)
	assert_eq(CampaignState.treasury_sm, 920)
	assert_eq(CampaignState.winter_grain_t, initial_grain, "A manifest or warrant is not a physical delivery.")
	assert_eq(int(CampaignState.four_ledgers_state.get("cargo_pending_t", 0)), 640)
	assert_eq(int(CampaignState.four_ledgers_state.get("route_flow", 0)), 43)
	assert_true(absf(float(convoy_party.get("speed", 0.0)) - 0.065 * 0.43) < 0.0001, "Manifest audit must improve the existing Goldmere convoy road-leg throughput.")
	assert_eq(int(CampaignState.four_ledgers_state.get("stage", 0)), 1)
	assert_eq(int(CampaignState.four_ledgers_state.get("next_offer_day", 0)), 88)
	var paid_once: int = CampaignState.treasury_sm
	CampaignState.resolve_dispatch_choice(first_choice)
	assert_eq(CampaignState.treasury_sm, paid_once, "A stage decision cannot be charged twice.")

	CampaignState.campaign_day = 87
	CampaignState.player_location_id = "krakens_reach"
	CampaignState.offer_four_ledgers_dispatch()
	assert_eq(offers.size(), 0, "The harbour decision cannot precede its earliest day.")
	CampaignState.campaign_day = 88
	CampaignState.player_location_id = "blackthorne_keep"
	CampaignState.offer_four_ledgers_dispatch()
	assert_eq(offers.size(), 0, "The harbour hearing requires actual arrival at Kraken's Reach.")
	CampaignState.player_location_id = "krakens_reach"
	CampaignState.offer_four_ledgers_dispatch()
	assert_eq(offers.size(), 1)
	var harbour: Dictionary = offers.pop_back()
	assert_eq(str(harbour.get("id", "")), "four_ledgers_01")
	assert_true(str(harbour.get("body", "")).contains("Hakon Strom"))
	assert_true(str(harbour.get("body", "")).contains("Haakon Greywake"), "Haakon remains distinct from High Admiral Hakon Strom.")
	assert_true(str(harbour.get("body", "")).contains("420 Chain Guard"))
	assert_true(str(harbour.get("body", "")).contains("Yseld Avarenne"))
	assert_true(str(harbour.get("body", "")).contains("Avarran pass law"))
	var troop_total: int = CampaignState.black_banner_active
	CampaignState.resolve_dispatch_choice((harbour.get("choices", []) as Array)[0] as Dictionary)
	assert_eq(CampaignState.treasury_sm, 800)
	assert_eq(CampaignState.black_banner_active, troop_total, "A commercial escort does not silently transfer Domain troops.")
	assert_eq(int(CampaignState.four_ledgers_state.get("stage", 0)), 2)
	assert_eq(int(CampaignState.four_ledgers_state.get("next_offer_day", 0)), 95)
	assert_true(absf(float(convoy_party.get("speed", 0.0)) - 0.065 * 0.58) < 0.0001, "Independent harbour inspection must improve the existing grain convoy route.")

	CampaignState.campaign_day = 95
	CampaignState.player_location_id = "krakens_reach"
	CampaignState.offer_four_ledgers_dispatch()
	assert_eq(offers.size(), 0, "The Exchange settlement requires physical arrival at Frostgate.")
	CampaignState.player_location_id = "frostgate"
	CampaignState.offer_four_ledgers_dispatch()
	assert_eq(offers.size(), 1)
	var settlement: Dictionary = offers.pop_back()
	assert_eq(str(settlement.get("id", "")), "four_ledgers_02")
	var settlement_body: String = str(settlement.get("body", "")).to_lower()
	assert_true(settlement_body.contains("general average"))
	assert_true(settlement_body.contains("aldric iii"))
	assert_true(settlement_body.contains("aldric"))
	assert_true(settlement_body.contains("peace"))
	assert_true(settlement_body.contains("five years and seven months"))
	assert_true(settlement_body.contains("outside the closed domain frontier"))
	var electors_before: int = CampaignState.electors_pledged
	var grain_before_receipt: int = CampaignState.winter_grain_t
	CampaignState.resolve_dispatch_choice((settlement.get("choices", []) as Array)[0] as Dictionary)
	assert_eq(CampaignState.treasury_sm, 680)
	assert_eq(CampaignState.winter_grain_t, grain_before_receipt + 640)
	assert_true(absf(float(convoy_party.get("speed", 0.0)) - 0.065 * 0.83) < 0.0001, "The completed charter must restore the existing grain corridor's movement throughput.")
	assert_eq(int(CampaignState.four_ledgers_state.get("delivered_tonnes", 0)), 640)
	assert_eq(int(CampaignState.four_ledgers_state.get("cargo_pending_t", -1)), 0)
	assert_eq(str(CampaignState.four_ledgers_state.get("status", "")), "delivered")
	assert_eq(int(CampaignState.four_ledgers_state.get("stage", 0)), 3)
	assert_eq((CampaignState.four_ledgers_state.get("choice_history", []) as Array).size(), 3)
	assert_eq((CampaignState.four_ledgers_state.get("obligation_ledger", []) as Array).size(), 3)
	assert_eq(CampaignState.electors_pledged, electors_before, "The trade charter is not an Elector pledge.")
	var completed_grain: int = CampaignState.winter_grain_t
	CampaignState.resolve_dispatch_choice((settlement.get("choices", []) as Array)[0] as Dictionary)
	assert_eq(CampaignState.winter_grain_t, completed_grain, "The same 640 tonnes cannot be delivered twice.")
	assert_gte(CampaignState.SAVE_VERSION, 6, "The additive story state must not bump the save version.")

	var completed_save: Dictionary = CampaignState.serialize_state()
	CampaignState.four_ledgers_state = CampaignState._default_four_ledgers_state()
	assert_true(CampaignState.deserialize_state(completed_save))
	assert_eq(int(CampaignState.four_ledgers_state.get("delivered_tonnes", 0)), 640)
	assert_eq(CampaignState.winter_grain_t, completed_grain)
	convoy_party = _find_goldmere_convoy()
	assert_false(convoy_party.is_empty(), "The completed save must retain the existing convoy.")
	assert_true(absf(float(convoy_party.get("speed", 0.0)) - 0.065 * 0.83) < 0.0001, "Save loading must reapply the recorded corridor flow to the living grain convoy.")
	var restored_convoy_speed: float = -1.0
	for party: Dictionary in CampaignState.party_manager.parties:
		if str(party.get("id", "")) == "caravan_goldmere_grain":
			restored_convoy_speed = float(party.get("speed", -1.0))
			break
	assert_true(absf(restored_convoy_speed - 0.065 * 0.83) < 0.0001, "Save loading must reapply the recorded corridor flow to the living grain convoy.")
	assert_true(absf(float(convoy_party.get("speed", 0.0)) - 0.065 * 0.83) < 0.0001, "Loading a save must reapply the persisted convoy flow to the living party.")
	var legacy_save: Dictionary = completed_save.duplicate(true)
	legacy_save.erase("four_ledgers_state")
	assert_true(CampaignState.deserialize_state(legacy_save), "A legacy v6 save without this optional state must still load.")
	assert_eq(int(CampaignState.four_ledgers_state.get("stage", -1)), 0)
	assert_eq(int(CampaignState.four_ledgers_state.get("next_offer_day", 0)), 82)

	var malformed_save: Dictionary = completed_save.duplicate(true)
	malformed_save["four_ledgers_state"] = {
		"stage": 99, "pending_stage": 99, "next_offer_day": -500, "last_offer_day": 999,
		"route_flow": 999, "cargo_pending_t": 999, "delivered_tonnes": 999, "status": "invented",
		"choice_history": [{"stage": 0, "day": 1, "choice_id": "fake_charter"}],
		"obligation_ledger": [{"stage": 0, "day": 1, "holder": "", "entry": "forged"}]
	}
	assert_true(CampaignState.deserialize_state(malformed_save))
	assert_eq(int(CampaignState.four_ledgers_state.get("stage", 0)), 3)
	assert_eq(int(CampaignState.four_ledgers_state.get("pending_stage", 0)), -1)
	assert_eq(int(CampaignState.four_ledgers_state.get("route_flow", 0)), 100)
	assert_eq(int(CampaignState.four_ledgers_state.get("delivered_tonnes", 0)), 640)
	assert_eq(int(CampaignState.four_ledgers_state.get("cargo_pending_t", -1)), 0)
	assert_eq((CampaignState.four_ledgers_state.get("choice_history", []) as Array).size(), 0)
	assert_eq((CampaignState.four_ledgers_state.get("obligation_ledger", []) as Array).size(), 0)

	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup), "Restore the live campaign state after the test.")


func test_four_ledgers_archive_card_is_linked_to_the_existing_cast() -> void:
	var found: bool = false
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) != "ext_1061":
			continue
		found = true
		assert_eq(str(card.get("recordKind", "")), "campaign-story-architecture")
		assert_true((card.get("entityIds", []) as Array).has("hakon_strom"))
		assert_true((card.get("entityIds", []) as Array).has("elsbeth_goldmere"))
		assert_true((card.get("entityIds", []) as Array).has("yseld_avarenne"))
		for invariant: String in ["640 tonnes", "Ordel River Ledger", "Skeld Convoy Tonnage Ledger", "Goldmere Grain Writ Ledger", "Garamov Reserve Ledger", "Campaign Day 1", "general-average", "Seven Electors", "35–45 percent", "2,000–3,100 tonnes", "20.6–32 percent", "five years and seven months", "The High Pass and the Deep Keel", "hundreds of Avarrans and hundreds of Skelders", "Aldric", "Peace", "Night of Wrong Lanterns", "White Switchback", "Gate Opened for Gold"]:
			assert_true(str(card.get("entry", "")).to_lower().contains(invariant.to_lower()), "Archive entry must preserve %s." % invariant)
	assert_true(found, "The Four Ledgers story must be discoverable in the in-game Archive.")
	for character_id: String in ["hakon_strom", "elsbeth_goldmere", "talia_ordel", "ysra_hald", "yseld_avarenne", "verena_bargewell", "mina_pell", "jorin_vass", "eira_hald", "freya_skarsdottir"]:
		var character: Dictionary = Vault.characters_by_id.get(character_id, {}) as Dictionary
		assert_true((character.get("archiveRecordIds", []) as Array).has("ext_1061"), "The campaign story must be linked to %s." % character_id)


func test_skeld_suspension_keeps_the_640_tonnes_undelivered() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var offers: Array[Dictionary] = []
	var capture := func(dispatch: Dictionary) -> void:
		offers.append(dispatch.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)

	CampaignState.campaign_day = 95
	CampaignState.player_location_id = "frostgate"
	CampaignState.treasury_sm = 0
	CampaignState.winter_grain_t = 1234
	CampaignState.halvar_reckoning["pending_stage"] = -1
	CampaignState.valedorn_rivalry["pending_stage"] = -1
	CampaignState.four_ledgers_state = CampaignState._default_four_ledgers_state()
	CampaignState.eighth_measure = CampaignState._default_eighth_measure_state()
	CampaignState.eighth_measure["stage"] = CampaignState.EIGHTH_MEASURE_STAGE_COUNT
	CampaignState.four_ledgers_state["stage"] = 2
	CampaignState.four_ledgers_state["next_offer_day"] = 95
	CampaignState.four_ledgers_state["harbour_path"] = "suspended"
	CampaignState.four_ledgers_state["route_flow"] = 20
	CampaignState._apply_four_ledgers_route_flow()
	CampaignState.offer_four_ledgers_dispatch()
	assert_eq(offers.size(), 1)
	var settlement: Dictionary = offers.pop_back()
	var choices: Array = settlement.get("choices", []) as Array
	CampaignState.resolve_dispatch_choice(choices[2] as Dictionary)

	assert_eq(CampaignState.winter_grain_t, 1234, "A suspension cannot credit unreceived grain.")
	assert_eq(int(CampaignState.four_ledgers_state.get("delivered_tonnes", -1)), 0)
	assert_eq(int(CampaignState.four_ledgers_state.get("cargo_pending_t", 0)), 640)
	assert_eq(int(CampaignState.four_ledgers_state.get("route_flow", -1)), 0)
	var convoy_speed_after_suspension: float = -1.0
	for party: Dictionary in CampaignState.party_manager.parties:
		if str(party.get("id", "")) == "caravan_goldmere_grain":
			convoy_speed_after_suspension = float(party.get("speed", -1.0))
			break
	assert_eq(convoy_speed_after_suspension, 0.0, "Suspending Skeld convoy privileges must stop the linked grain corridor party.")
	assert_eq(str(CampaignState.four_ledgers_state.get("status", "")), "held")
	assert_eq(int(CampaignState.four_ledgers_state.get("stage", 0)), 3)
	assert_eq(CampaignState.treasury_sm, 0, "The no-settlement option must not invent a cost or a payment.")
	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup), "Restore the live campaign state after the test.")
