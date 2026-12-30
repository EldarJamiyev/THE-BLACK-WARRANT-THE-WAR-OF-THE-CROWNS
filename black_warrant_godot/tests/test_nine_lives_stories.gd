extends GutTest
## Nineteen new three-stage character stories reuse the existing v6 ten-character CampaignState controller.

const NINETEEN_ARCS: Array[String] = [
	"torsten_frostmane", "hakon_strom", "verena_bargewell", "brennan_oakhart", "rowena_briar",
	"edwyn_marr", "helena_veyrmark", "mira_solen", "gideon_marches",
	"mirena_vaust", "edric_aldricson", "zahra_khalid", "albrecht_silvermint", "valric_thornwall",
	"oswin_ironholt", "cedric_ashbourne", "lysa_quill", "hakon_beacon", "seraphine_varkhan"
]
const FIRST_DAYS: Dictionary = {
	"torsten_frostmane": 370, "hakon_strom": 382, "verena_bargewell": 394,
	"brennan_oakhart": 406, "rowena_briar": 418, "edwyn_marr": 430,
	"helena_veyrmark": 442, "mira_solen": 454, "gideon_marches": 466,
	"mirena_vaust": 478, "edric_aldricson": 490, "zahra_khalid": 502, "albrecht_silvermint": 514,
	"valric_thornwall": 526, "oswin_ironholt": 538, "cedric_ashbourne": 550, "lysa_quill": 562,
	"hakon_beacon": 574, "seraphine_varkhan": 586
}
const LOCATIONS: Dictionary = {
	"torsten_frostmane": "frostspire_bastion", "hakon_strom": "krakens_reach",
	"verena_bargewell": "five_mouths", "brennan_oakhart": "stags_leap",
	"rowena_briar": "thornhall", "edwyn_marr": "valedorn_city",
	"helena_veyrmark": "silvercross", "mira_solen": "falcrest",
	"gideon_marches": "thornwall_keep",
	"mirena_vaust": "valedorn_city", "edric_aldricson": "valedorn_city",
	"zahra_khalid": "aurevannis", "albrecht_silvermint": "silvercross",
	"valric_thornwall": "the_monolith", "oswin_ironholt": "ironvale",
	"cedric_ashbourne": "valedorn_city", "lysa_quill": "valedorn_city",
	"hakon_beacon": "krakens_reach", "seraphine_varkhan": "aurevannis"
}

func _clear_other_pending_dispatches() -> void:
	CampaignState.halvar_reckoning["pending_stage"] = -1
	CampaignState.eighth_measure["pending_stage"] = -1
	CampaignState.valedorn_rivalry["pending_stage"] = -1
	CampaignState.four_ledgers_state["pending_stage"] = -1
	CampaignState.black_stair_rivalry["pending_stage"] = -1
	CampaignState.sanctuary_cold_war["pending_stage"] = -1
	CampaignState.weir_ford_state["pending_stage"] = -1
	CampaignState.three_seal_crisis["pending_stage"] = -1
	CampaignState.silver_thaw_state["pending_stage"] = -1
	CampaignState.six_character_cycle["pending_stage"] = -1
	CampaignState.winter_broken_measures["pending_stage"] = -1
	CampaignState.aliya_salt_mire["pending_stage"] = -1

func _completed_arc(arc_id: String) -> Dictionary:
	var first_day: int = CampaignState._ten_character_story_first_day(arc_id)
	var history: Array = []
	for stage: int in range(3):
		var stage_data: Dictionary = CampaignState._ten_character_story_stage_data(arc_id, stage)
		var options: Array = stage_data.get("choices", []) as Array
		assert_eq(options.size(), 3, "%s stage %d must have exactly three choices." % [arc_id, stage])
		var choice: Dictionary = options[0] as Dictionary
		history.append({
			"stage": stage,
			"day": first_day + stage * 4,
			"choice_id": str(choice.get("ten_character_story_choice_id", ""))
		})
	return {
		"stage": 3, "next_offer_day": 0, "pending_stage": -1,
		"last_offer_day": first_day + 8, "last_resolved_day": first_day + 8,
		"opening_choice": str(history[0].get("choice_id", "")),
		"middle_choice": str(history[1].get("choice_id", "")),
		"final_choice": str(history[2].get("choice_id", "")),
		"status": "complete", "choice_history": history, "obligation_ledger": []
	}

func _prepare_arcs(target_id: String) -> void:
	var arcs: Dictionary = CampaignState._default_ten_character_story_state().get("arcs", {}) as Dictionary
	var target_day: int = int(FIRST_DAYS[target_id])
	for arc_id: String in CampaignState._ten_character_story_arc_ids():
		if arc_id == target_id:
			continue
		var first_day: int = CampaignState._ten_character_story_first_day(arc_id)
		if NINETEEN_ARCS.has(arc_id) and first_day > target_day:
			continue
		arcs[arc_id] = _completed_arc(arc_id)
	CampaignState.ten_character_story_state = {"arcs": arcs}

func _arc_state(arc_id: String) -> Dictionary:
	return (CampaignState.ten_character_story_state.get("arcs", {}) as Dictionary).get(arc_id, {}) as Dictionary

func test_all_nineteen_stories_run_three_location_gated_stages() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var offers: Array[Dictionary] = []
	var capture: Callable = func(dispatch: Dictionary) -> void:
		offers.append(dispatch.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)
	_clear_other_pending_dispatches()
	var treasury_before: int = CampaignState.treasury_sm
	var grain_before: int = CampaignState.winter_grain_t
	var troops_before: Array[Dictionary] = CampaignState.party_troops.duplicate(true)
	var trust_before: Dictionary = CampaignState.character_trust.duplicate(true)
	var polity_before: Dictionary = CampaignState.polity_relations.duplicate(true)
	var electors_before: Dictionary = CampaignState.elector_standings.duplicate(true)
	var pledges_before: int = CampaignState.electors_pledged
	var speed_before: int = CampaignState.speed

	for arc_id: String in NINETEEN_ARCS:
		_prepare_arcs(arc_id)
		var first_day: int = int(FIRST_DAYS[arc_id])
		var location: String = str(LOCATIONS[arc_id])
		CampaignState.campaign_day = first_day
		CampaignState.player_location_id = "blackthorne_keep"
		CampaignState.offer_ten_character_story_dispatch()
		assert_eq(offers.size(), 0, "%s must require its own existing seat." % arc_id)
		CampaignState.player_location_id = location
		CampaignState.offer_ten_character_story_dispatch()
		assert_eq(offers.size(), 1, "%s stage 0 should be offered at its first eligible day." % arc_id)

		for stage: int in range(3):
			if stage > 0:
				CampaignState.campaign_day = first_day + stage * 4
				CampaignState.player_location_id = location
				CampaignState.offer_ten_character_story_dispatch()
			assert_eq(offers.size(), 1, "%s stage %d should be offered." % [arc_id, stage])
			var dispatch: Dictionary = offers.pop_back()
			assert_eq(str(dispatch.get("id", "")), "ten_character_story_%s_%02d" % [arc_id, stage])
			assert_eq((dispatch.get("choices", []) as Array).size(), 3)
			assert_eq(CampaignState.speed, 0, "The existing sovereign dispatch smart-pauses.")
			if stage > 0:
				var previous: Array = _arc_state(arc_id).get("choice_history", []) as Array
				assert_true(str(dispatch.get("body", "")).contains(str((previous[-1] as Dictionary).get("choice_id", ""))), "Later stages must carry the exact prior player choice.")

			var options: Array = dispatch.get("choices", []) as Array
			var selected: Dictionary = (options[(stage + NINETEEN_ARCS.find(arc_id)) % 3] as Dictionary).duplicate(true)
			assert_true(CampaignState._can_resolve_ten_character_story_choice(selected))
			var forged: Dictionary = selected.duplicate(true)
			forged["grain"] = 1
			assert_false(CampaignState._can_resolve_ten_character_story_choice(forged), "Story choices cannot inject grain.")
			forged = selected.duplicate(true)
			forged["trust_character"] = "eldar_garamov"
			forged["trust_delta"] = 10
			assert_false(CampaignState._can_resolve_ten_character_story_choice(forged), "Story choices cannot inject relationship changes.")

			var pending_save: Dictionary = CampaignState.serialize_state()
			CampaignState.ten_character_story_state = {}
			assert_true(CampaignState.deserialize_state(pending_save), "Pending choice must survive the existing v6 save/load path.")
			assert_eq(int(_arc_state(arc_id).get("pending_stage", -1)), stage)
			CampaignState.resolve_dispatch_choice(selected)
			assert_eq(int(_arc_state(arc_id).get("stage", -1)), stage + 1)
			assert_eq(int(_arc_state(arc_id).get("pending_stage", 99)), -1)
			assert_eq((_arc_state(arc_id).get("choice_history", []) as Array).size(), stage + 1)
			assert_eq((_arc_state(arc_id).get("obligation_ledger", []) as Array).size(), stage + 1)
			assert_eq(str(CampaignState.player_location_id), location, "A story choice cannot move the player or invent a route.")

		assert_eq(int(_arc_state(arc_id).get("stage", -1)), 3)
		assert_eq(str(_arc_state(arc_id).get("status", "")), "complete")
		assert_eq((_arc_state(arc_id).get("choice_history", []) as Array).size(), 3)

	assert_eq(CampaignState.treasury_sm, treasury_before)
	assert_eq(CampaignState.winter_grain_t, grain_before)
	assert_eq(CampaignState.party_troops, troops_before)
	assert_eq(CampaignState.character_trust, trust_before)
	assert_eq(CampaignState.polity_relations, polity_before)
	assert_eq(CampaignState.elector_standings, electors_before)
	assert_eq(CampaignState.electors_pledged, pledges_before)
	assert_gte(CampaignState.SAVE_VERSION, 6)
	CampaignState.speed = speed_before
	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup), "Restore campaign state after the test.")

func test_legacy_v6_saves_past_new_arc_days_do_not_get_retroactive_dispatches() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	CampaignState.campaign_day = 700
	var migrated: Dictionary = CampaignState._sanitize_ten_character_story_state({"arcs": {}})
	var arcs: Dictionary = migrated.get("arcs", {}) as Dictionary
	for arc_id: String in NINETEEN_ARCS:
		var item: Dictionary = arcs.get(arc_id, {}) as Dictionary
		assert_eq(int(item.get("stage", -1)), 3)
		assert_eq(int(item.get("next_offer_day", -1)), 0)
		assert_eq(str(item.get("status", "")), "legacy_migrated_not_retroactive")
		assert_eq(int(item.get("pending_stage", -1)), -1)
	assert_true(CampaignState.deserialize_state(backup))
