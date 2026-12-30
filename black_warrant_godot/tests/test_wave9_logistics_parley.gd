extends GutTest
## Wave 9b GUT Verification — SupplyLogisticsSim, CognitiveParleyEngine, Timeline UI & UX Upgrades.

const _Logistics := preload("res://src/world_sim/supply_logistics_sim.gd")
const _Parley := preload("res://src/world_sim/cognitive_parley_engine.gd")
const _DailyTick := preload("res://src/core/campaign_modules/sandbox_daily_tick.gd")

func test_supply_logistics_wagons_interception_winter_stress_and_roundtrip() -> void:
	var sim: SupplyLogisticsSim = _Logistics.new()
	sim.reset_canonical(1900)
	var d1: Dictionary = sim.dispatch_supply_wagon("blackthorne_keep", "frostgate", 80, 2, true)
	assert_true(bool(d1.get("ok", false)), "Escorted wagon dispatch must succeed.")
	var w1_id: String = str((d1["wagon"] as Dictionary)["id"])
	var d2: Dictionary = sim.dispatch_supply_wagon("blackthorne_keep", "greybridge", 60, 3, false)
	var w2_id: String = str((d2["wagon"] as Dictionary)["id"])
	var ic: Dictionary = sim.intercept_wagon(w2_id, "Ashen Raiders")
	assert_true(bool(ic.get("ok", false)), "Raider interception must succeed.")
	assert_eq(int(ic["lost_t"]), 60, "Intercepted cargo must match wagon cargo.")

	var rep_day1: Dictionary = sim.step_daily_logistics(21, "Deep Winter (Blackfrost)", 240, [78, 62, 44, 26, 12], 88)
	assert_true(bool(rep_day1["is_winter"]), "Day 21 Blackfrost must register winter.")
	assert_true(bool(rep_day1["storm_active"]), "Day 21 (divisible by 7) must trigger snowstorm demand.")
	var rep_day2: Dictionary = sim.step_daily_logistics(22, "Deep Winter (Blackfrost)", 240, [78, 62, 44, 26, 12], 88)
	assert_eq(int(rep_day2["delivered_t"]), 80, "Wagon 1 must arrive after 2 hops delivering 80 t.")
	var preview: Dictionary = _DailyTick.step_supply_logistics_preview(CampaignState, sim)
	assert_true(preview.has("granary_reserve_t"), "SandboxDailyTick preview hook must return reserve.")
	var snap: Dictionary = sim.serialize()
	var sim2: SupplyLogisticsSim = _Logistics.new()
	sim2.deserialize(snap)
	assert_eq(sim2.granary_reserve_t, sim.granary_reserve_t, "Granary reserve must round-trip cleanly.")
	assert_eq(sim2.cumulative_intercepted_t, 60, "Intercepted tonnes must round-trip cleanly.")

func test_cognitive_parley_epistemic_offline_and_openrouter_gate() -> void:
	var char_rec: Dictionary = {"id": "korvin_varga", "name": "Korvin Varga"}
	var live_snap: Dictionary = {
		"winter_grain_t": 410,
		"winter_storm_active": true,
		"caravan_runs": 42,
		"active_policies_count": 3,
		"forged_weapons_count": 2,
		"has_spouse": true,
		"ai_conflict_events": 11,
		"trust": 82
	}
	var ep: Dictionary = {
		"facts": ["Stratum III timbering inspected clean."],
		"beliefs": ["Winter passes close early."],
		"rumors": ["A sleigh caravan paused at Greybridge."]
	}
	var g_res: Dictionary = _Parley.compose_live_parley_reply(char_rec, "How is the winter grain reserve?", live_snap, ep)
	assert_eq(str(g_res["source"]), "offline_epistemic")
	assert_eq(str(g_res["topic"]), "winter_granary")
	assert_string_contains(str(g_res["reply"]), "410 tonnes")
	var t_res: Dictionary = _Parley.compose_live_parley_reply(char_rec, "Report on caravan trade.", live_snap, ep)
	assert_eq(str(t_res["topic"]), "trade_caravans")
	assert_string_contains(str(t_res["reply"]), "42 caravan runs")
	var off_llm: Dictionary = _Parley.build_openrouter_request_payload({"ALLOW_LOCAL_LLM": "0"}, char_rec, "Hello", live_snap, ep)
	assert_false(bool(off_llm["enabled"]), "Without OPENROUTER_API_KEY, hook must stay offline.")
	var ban_llm: Dictionary = _Parley.build_openrouter_request_payload({"ALLOW_LOCAL_LLM": "1", "OPENROUTER_MODEL": "m", "OPENROUTER_API_KEY": "k"}, char_rec, "Hello", live_snap, ep)
	assert_false(bool(ban_llm["enabled"]), "ALLOW_LOCAL_LLM != 0 must be blocked.")

func test_wave9_ui_screens_sparklines_electors_timeline_zero_orphans() -> void:
	var timeline := RealmAlmanacTimelineUI.new()
	add_child_autofree(timeline)
	timeline.set_entries_override([
		"Day 2 · 08:00 — Goldmere caravan cleared (+260 t grain).",
		"Day 10 · 14:00 — Siege victory at Frostgate.",
		"Day 20 · 06:00 — Deep Winter storm slows northern pass."
	])
	timeline.set_category_filter("War")
	assert_eq(timeline.get_filtered_count(), 1, "War filter must isolate siege victory entry.")
	timeline.set_category_filter("All")
	assert_eq(timeline.get_filtered_count(), 3, "All filter must show all 3 entries.")

	var market := SettlementMarketUI.new()
	market.setup("blackthorne_keep")
	add_child_autofree(market)
	assert_eq(market.get_sparkline_sample_count(), 30, "Market sparkline must plot 30 daily samples.")

	var council := KingdomCouncilUI.new()
	add_child_autofree(council)
	assert_string_contains(council.get_elector_tracker_text(), "4 required", "Council UI must display live 4/7 Elector tracker.")
	council.set_policy_filter("Active")
	council.set_policy_filter("All")

	var dynasty := DynastyTreeUI.new()
	add_child_autofree(dynasty)
	await wait_process_frames(1)
	assert_no_new_orphans("Wave 9b logistics, parley & UI checks must leave zero orphans.")
