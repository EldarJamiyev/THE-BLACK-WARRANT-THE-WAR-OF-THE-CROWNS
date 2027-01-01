extends GutTest
## The authored historical story closes at Campaign Day 1; ordinary campaign choices remain playable.

func test_authored_story_dispatches_and_stale_choices_stop_at_campaign_opening() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var backup_speed: int = CampaignState.speed
	var offers: Array[Dictionary] = []
	var capture: Callable = func(payload: Dictionary) -> void:
		offers.append(payload)
	CampaignState.dispatch_offered.connect(capture)

	for day: int in [1, 2, 15, 36, 82, 108, 161, 183, 380, 586, 1116]:
		CampaignState.campaign_day = day
		CampaignState._offer_pre_campaign_story_dispatches()
		assert_eq(offers.size(), 0, "No authored story chain may be offered on or after Campaign Day 1.")

	# The cutoff must not disable ordinary campaign simulation decisions.
	CampaignState.campaign_day = 2
	var gameplay_offers: Array[Dictionary] = []
	var gameplay_capture: Callable = func(payload: Dictionary) -> void:
		gameplay_offers.append(payload.duplicate(true))
	CampaignState.dispatch_offered.connect(gameplay_capture)
	CampaignState._check_frontier_dispatches()
	CampaignState.dispatch_offered.disconnect(gameplay_capture)
	assert_eq(gameplay_offers.size(), 1, "The ordinary Day-2 frontier/economy dispatch remains playable.")
	assert_eq(str(gameplay_offers[0].get("id", "")), "frostgate_grain_audit")

	# Former Day-5/8/11 Cassian inquiry and Day-13/14 rivalry/counter-watch
	# narrative triggers are also retired; ordinary gameplay dispatches remain separate.
	for day: int in [5, 8, 11, 13, 14]:
		CampaignState.campaign_day = day
		var legacy_offers: Array[Dictionary] = []
		var legacy_capture: Callable = func(payload: Dictionary) -> void:
			legacy_offers.append(payload)
		CampaignState.dispatch_offered.connect(legacy_capture)
		CampaignState._check_frontier_dispatches()
		CampaignState.dispatch_offered.disconnect(legacy_capture)
		assert_eq(legacy_offers.size(), 0, "No authored narrative dispatch may be scheduled after Campaign Day 1.")

	CampaignState.campaign_day = 1
	CampaignState.treasury_sm = 1000
	CampaignState.winter_grain_t = 100
	var story_choice_keys: Array[String] = [
		"halvar_stage", "garamov_family_stage", "eighth_measure_stage", "valedorn_rivalry_stage",
		"four_ledgers_stage", "black_stair_rivalry_stage", "sanctuary_cold_war_stage",
		"weir_ford_stage", "three_seal_crisis_stage", "silver_thaw_stage",
		"six_character_cycle_stage", "winter_broken_measures_stage",
		"ten_character_story_stage", "aliya_salt_mire_stage", "five_accounts_stage",
		"cassian_evidence", "rivalry_choice", "odran_nhal_choice"
	]
	for key: String in story_choice_keys:
		var stale_choice: Dictionary = {"sm": -50, "grain": -5}
		stale_choice[key] = 0
		CampaignState.resolve_dispatch_choice(stale_choice)
	assert_eq(CampaignState.treasury_sm, 1000, "A stale authored-story choice must not debit or credit silver.")
	assert_eq(CampaignState.winter_grain_t, 100, "A stale authored-story choice must not alter grain.")

	# The cutoff is narrative-only: ordinary player-driven gameplay choices still resolve.
	CampaignState.resolve_dispatch_choice({"sm": 5})
	assert_eq(CampaignState.treasury_sm, 1005, "Ordinary campaign gameplay remains active after the story ends.")

	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup), "Restore the autoload state after the boundary regression test.")
	CampaignState.speed = backup_speed
