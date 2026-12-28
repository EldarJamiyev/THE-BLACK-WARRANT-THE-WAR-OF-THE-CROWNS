extends GutTest
## Automated GUT suite for Milestone 1 — Living Campaign World:
## Verifies continuous mounted travel along A* corridors, terrain/weather speed, 18 living AI parties,
## Epistemic road-rumor generation, and Save/Load persistence round-trip.

func test_continuous_mounted_travel_and_smart_pause_arrival() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	CampaignState.player_location_id = "blackthorne_keep"
	CampaignState.march_target_id = ""
	CampaignState.march_progress = 0.0
	CampaignState.active_march_path.clear()
	var grain_start: int = CampaignState.winter_grain_t

	# Verify paused clock (speed == 0) strictly freezes all AI parties (0.0 displacement)
	CampaignState.speed = 0
	var paused_p0: float = float(CampaignState.party_manager.parties[0].get("progress", 0.0)) if CampaignState.party_manager != null and not CampaignState.party_manager.parties.is_empty() else 0.0
	CampaignState.step_living_world(0.5)
	var paused_p1: float = float(CampaignState.party_manager.parties[0].get("progress", 0.0)) if CampaignState.party_manager != null and not CampaignState.party_manager.parties.is_empty() else 0.0
	assert_eq(paused_p0, paused_p1, "Paused clock (speed == 0) must keep all AI parties strictly frozen")

	CampaignState.command_march_to("greybridge")
	assert_eq(CampaignState.speed, 1, "Marching from pause auto-engages 1x travel speed")
	assert_false(CampaignState.march_target_id.is_empty(), "Active hop must be populated")

	# Step continuous simulation until Eldar arrives at Greybridge (resuming if a Day-2 dispatch triggers Smart Pause)
	var safety: int = 0
	while not CampaignState.march_target_id.is_empty() and safety < 240:
		if CampaignState.speed == 0:
			CampaignState.speed = 1
		CampaignState.step_living_world(0.25)
		safety += 1

	assert_eq(CampaignState.player_location_id, "greybridge", "Eldar & Mortuus must arrive cleanly at Greybridge")
	assert_eq(CampaignState.speed, 0, "tactical Smart Pause must pause clock on destination arrival")
	assert_lt(CampaignState.winter_grain_t, grain_start, "Marching along corridors must consume real winter grain")
	assert_gt(CampaignState.party_fatigue, 0.0, "Continuous riding must accumulate travel fatigue")

	CampaignState.deserialize_state(backup)

func test_living_ai_parties_epistemic_rumors_and_save_persistence() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var pm := CampaignPartyManager.new()
	pm.initialize_default_parties(Vault.settlements_by_id, Vault.routes)
	assert_gte(pm.parties.size(), 18, "Living sandbox world must spawn at least 18 AI parties across the Seven Empires")

	var p0_before: float = float(pm.parties[0].get("progress", 0.0))
	for _i: int in range(12):
		pm.step_parties(0.5, false, 1, Vault.settlements_by_id)
	var p0_after: float = float(pm.parties[0].get("progress", 0.0))
	assert_ne(p0_before, p0_after, "AI parties must actively travel along road corridors")

	# Verify Roads-Have-Memory + Epistemic rumor trigger when a hostile raider intersects a caravan on the same edge
	var r_route: Array = ["greybridge", "frostgate"]
	pm.parties[0]["kind"] = "raider"
	pm.parties[0]["hostile"] = true
	pm.parties[0]["route"] = r_route
	pm.parties[0]["hop_idx"] = 0
	pm.parties[0]["progress"] = 0.50
	pm.parties[1]["kind"] = "caravan"
	pm.parties[1]["hostile"] = false
	pm.parties[1]["route"] = r_route
	pm.parties[1]["hop_idx"] = 0
	pm.parties[1]["progress"] = 0.51
	pm._rumor_cooldown = 0.0
	var rumors: Array[String] = pm.step_parties(0.1, false, 2, Vault.settlements_by_id)
	assert_gte(rumors.size(), 1, "Raider intercepting caravan must emit delayed Epistemic road rumor")
	assert_true(pm.is_road_contested("greybridge", "frostgate"), "Intercepted corridor must be marked Contested")

	# Verify full Save/Load round-trip of living world parties & contested roads
	CampaignState.party_manager = pm
	CampaignState.party_follow_active = true
	var snap: Dictionary = CampaignState.serialize_state()
	CampaignState.party_manager = CampaignPartyManager.new()
	CampaignState.party_follow_active = false
	assert_true(CampaignState.deserialize_state(snap))
	assert_true(CampaignState.party_follow_active, "Party-follow preference must persist across save/reload")
	assert_true(CampaignState.party_manager.is_road_contested("greybridge", "frostgate"), "Contested road memory must survive save/reload")
	assert_eq(CampaignState.party_manager.parties.size(), pm.parties.size(), "All living AI parties must survive save/reload")

	CampaignState.deserialize_state(backup)


func test_iron_trinity_day_13_dispatch_and_saved_response() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	CampaignState.campaign_day = 13
	CampaignState.speed = 0
	CampaignState.rivalry_state = { "response": "" }
	CampaignState.treasury_sm = 1000
	CampaignState.watch_station_readiness = 92
	var offers: Array[Dictionary] = []
	var capture_offer: Callable = func(payload: Dictionary) -> void:
		offers.append(payload)
	CampaignState.dispatch_offered.connect(capture_offer)
	CampaignState._check_frontier_dispatches()
	assert_eq(offers.size(), 1, "Day 13 must offer the Iron Trinity dossier exactly once per unresolved response")
	assert_eq(str(offers[0].get("id", "")), "iron_trinity_road_dossier")
	assert_eq((offers[0].get("choices", []) as Array).size(), 3, "All three responses must be presented")
	CampaignState.dispatch_offered.disconnect(capture_offer)

	var secure_choice: Dictionary = (offers[0]["choices"] as Array)[1] as Dictionary
	CampaignState.resolve_dispatch_choice(secure_choice)
	assert_eq(CampaignState.treasury_sm, 740, "Frontier readiness must consume the stated silver cost")
	assert_eq(CampaignState.watch_station_readiness, 96, "The chosen rotation must improve existing readiness by four")
	assert_eq(str(CampaignState.rivalry_state.get("response", "")), "secure_frontier")

	var saved: Dictionary = CampaignState.serialize_state()
	CampaignState.rivalry_state = { "response": "" }
	assert_true(CampaignState.deserialize_state(saved), "The rivalry response must survive save/load")
	assert_eq(str(CampaignState.rivalry_state.get("response", "")), "secure_frontier")
	CampaignState.dispatch_offered.connect(capture_offer)
	CampaignState._check_frontier_dispatches()
	CampaignState.dispatch_offered.disconnect(capture_offer)
	assert_eq(offers.size(), 1, "A resolved Day 13 dispatch must not reappear after save/load")

	var darius: Dictionary = Vault.characters_by_id.get("darius_varkhan", {}) as Dictionary
	var darius_reply: String = CampaignState.generate_offline_parley_reply(darius, "Explain the road mandate rivalry", "iron_trinity")
	assert_true(darius_reply.contains("strengthened your boundary"), "Darius's parley must reflect the selected defensive response")
	var roderic: Dictionary = Vault.characters_by_id.get("roderic_vael", {}) as Dictionary
	var roderic_reply: String = CampaignState.generate_offline_parley_reply(roderic, "Explain the road mandate rivalry", "iron_trinity")
	assert_true(roderic_reply.contains("line of sentries"), "Roderic's parley must retain his distinct response")
	assert_eq(Vault.search_story_cards("iron trinity", 5).size(), 1, "The rivalry dossier must be searchable in the in-game archive")
	CampaignState.deserialize_state(backup)
