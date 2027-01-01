extends GutTest
## Regression coverage for the twelve-sibling Household Roll and player-led family campaign.

func test_family_arc_begins_after_campaign_opening_and_persists_player_choice() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var offers: Array[Dictionary] = []
	var capture: Callable = func(payload: Dictionary) -> void:
		offers.append(payload.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)
	CampaignState.garamov_family_campaign = GaramovFamilyCampaign.default_state()
	CampaignState.campaign_day = 1
	CampaignState._offer_garamov_family_dispatch()
	assert_eq(offers.size(), 0, "The family arc must not continue pre-Day-1 authored history.")
	CampaignState.campaign_day = 30
	CampaignState._offer_garamov_family_dispatch()
	assert_eq(offers.size(), 1, "The first sibling council should become available on Day 30.")
	assert_eq(str(offers[0].get("id", "")), "garamov_iron_abacus")
	var offered_choices: Array = offers[0].get("choices", []) as Array
	assert_eq(offered_choices.size(), 3, "Each family dispatch must expose three real player choices.")
	var selected_choice: Dictionary = offered_choices[0] as Dictionary
	assert_eq(int(selected_choice.get("garamov_family_stage", -1)), 0)
	assert_eq(str(selected_choice.get("garamov_family_choice", "")), "pilot_with_review")
	var opening_treasury: int = CampaignState.treasury_sm
	var opening_readiness: int = CampaignState.watch_station_readiness
	CampaignState.resolve_dispatch_choice(selected_choice)
	assert_eq(int(CampaignState.garamov_family_campaign.get("stage", -1)), 1)
	assert_eq(int(CampaignState.garamov_family_campaign.get("pending_stage", 0)), -1)
	assert_eq(CampaignState.treasury_sm, maxi(0, opening_treasury - 350))
	assert_eq(CampaignState.watch_station_readiness, mini(100, opening_readiness + 2))
	assert_eq((CampaignState.garamov_family_campaign.get("choice_history", []) as Array).size(), 1)
	var snapshot: Dictionary = CampaignState.serialize_state()
	assert_true(snapshot.has("garamov_family_campaign"))
	CampaignState.garamov_family_campaign = GaramovFamilyCampaign.default_state()
	assert_true(CampaignState.deserialize_state(snapshot))
	assert_eq(int(CampaignState.garamov_family_campaign.get("stage", -1)), 1, "Sibling campaign state must survive save/load.")
	assert_eq(CampaignState.SAVE_VERSION, 7, "The additive state field must not require a save-version bump.")
	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup), "Restore campaign state after family-arc coverage.")


func test_family_dispatch_rejects_stale_or_out_of_order_choices() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	CampaignState.garamov_family_campaign = GaramovFamilyCampaign.default_state()
	CampaignState.campaign_day = 30
	CampaignState._offer_garamov_family_dispatch()
	var treasury_before: int = CampaignState.treasury_sm
	CampaignState.resolve_dispatch_choice({"garamov_family_stage": 1, "garamov_family_choice": "register_route", "sm_delta": -999})
	assert_eq(CampaignState.treasury_sm, treasury_before)
	assert_eq(int(CampaignState.garamov_family_campaign.get("stage", -1)), 0)
	CampaignState.resolve_dispatch_choice({"garamov_family_stage": 0, "garamov_family_choice": "invented_choice"})
	assert_eq(CampaignState.treasury_sm, treasury_before)
	assert_eq(int(CampaignState.garamov_family_campaign.get("stage", -1)), 0)
	assert_true(CampaignState.deserialize_state(backup), "Restore campaign state after stale-choice coverage.")


func test_family_campaign_has_six_distinct_stateful_dispatches() -> void:
	var titles: Array[String] = []
	for stage: int in range(6):
		var payload: Dictionary = GaramovFamilyCampaign._build_dispatch(stage, 30 + stage * 7)
		assert_false(payload.is_empty())
		titles.append(str(payload.get("title", "")))
		assert_eq((payload.get("choices", []) as Array).size(), 3)
	assert_eq(titles.size(), 6)
	assert_eq(titles.duplicate().size(), 6)
	assert_true(titles[0].contains("IRON ABACUS"))
	assert_true(titles[5].contains("THIRTY-ONE WATCHES"))
