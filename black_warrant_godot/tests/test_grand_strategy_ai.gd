extends GutTest
## Verifies GrandStrategyEngine A* 120-settlement routing, 13-polity Utility AI,
## 4-treaty diplomacy matrix, Academy & Watch Stations, and Epistemic Separation.

func test_astar_routing_blackthorne_to_valedorn_and_aurevannis() -> void:
	var engine: GrandStrategyEngine = GrandStrategyEngine.new()
	var path_val: Array[String] = engine.find_route("blackthorne_keep", "valedorn_city", Vault.settlements_by_id, Vault.routes)
	assert_gt(path_val.size(), 1, "A* must find a multi-hop route from Blackthorne Keep to Valedorn City")
	assert_eq(path_val[0], "blackthorne_keep")
	assert_eq(path_val[path_val.size() - 1], "valedorn_city")
	var dist_val: int = engine.compute_route_distance_km(path_val, Vault.settlements_by_id)
	assert_gt(dist_val, 0, "Computed route distance to Valedorn City must be positive km")

	var path_aur: Array[String] = engine.find_route("blackthorne_keep", "aurevannis", Vault.settlements_by_id, Vault.routes)
	assert_gt(path_aur.size(), 1, "A* must find a route from Blackthorne Keep to Aurevannis (Ashen Empire capital)")
	assert_eq(path_aur[0], "blackthorne_keep")
	assert_eq(path_aur[path_aur.size() - 1], "aurevannis")
	var dist_aur: int = engine.compute_route_distance_km(path_aur, Vault.settlements_by_id)
	assert_gt(dist_aur, 0, "Computed route distance to Aurevannis must be positive km")

func test_thirteen_polity_utility_ai_and_treaty_negotiation() -> void:
	var engine: GrandStrategyEngine = GrandStrategyEngine.new()
	var relations: Dictionary = engine.create_initial_polity_relations(Vault.polities)
	assert_gte(relations.size(), 13, "All 13 canonical polities must be initialized in diplomatic relations")

	var state: Dictionary = {
		"campaign_day": 4,
		"is_winter": true,
		"winter_blend": 0.72,
		"electors_pledged": 2,
		"watch_station_readiness": 92,
		"polity_relations": relations
	}
	var dispatches: Array[String] = engine.step_polities_daily(Vault.polities, state)
	assert_lte(dispatches.size(), 2, "Daily utility AI dispatches must stay bounded (<= 2/day)")
	for pid_var: Variant in relations.keys():
		var rec: Dictionary = relations[pid_var] as Dictionary
		var standing: int = int(rec.get("standing", 0))
		assert_gte(standing, -100, "Standing must stay >= -100")
		assert_lte(standing, 100, "Standing must stay <= 100")

	# Verify Treaty check + application on Veyrmark (starts Cordial >= 30)
	var check_ok: Dictionary = engine.can_negotiate_treaty("veyrmark", "trade_writ", relations, 5000)
	assert_true(bool(check_ok.get("ok", false)), "Trade Writ with Veyrmark must pass standing & treasury check")
	var applied: Dictionary = engine.apply_treaty("veyrmark", "trade_writ", relations)
	assert_eq(str(applied.get("id", "")), "trade_writ")
	var yields: Dictionary = engine.compute_daily_treaty_yields(relations)
	assert_eq(int(yields.get("active_treaties", 0)), 1)
	assert_eq(int(yields.get("daily_sm", 0)), 95, "Trade Writ yields +95 SM daily")

func test_academy_watch_stations_and_epistemic_separation() -> void:
	var engine: GrandStrategyEngine = GrandStrategyEngine.new()
	var drill: Dictionary = engine.compute_academy_drill_outcome(1, 88)
	assert_eq(int(drill.get("next_level", 0)), 2)
	assert_eq(int(drill.get("next_readiness", 0)), 93)
	assert_eq(int(drill.get("cadets_trained_delta", 0)), 12)

	var ledger: Dictionary = engine.create_initial_epistemic_ledger()
	var eldar_ep: Dictionary = engine.get_character_epistemic(ledger, "eldar_garamov")
	assert_gt((eldar_ep.get("facts", []) as Array).size(), 0, "Eldar must hold established facts")
	assert_gt((eldar_ep.get("beliefs", []) as Array).size(), 0, "Eldar must hold beliefs")
	assert_gt((eldar_ep.get("rumors", []) as Array).size(), 0, "Eldar must hold rumors")

	engine.record_epistemic_entry(ledger, "korvin_varga", "facts", "Stratum III ironvein survey confirmed.")
	var korvin_ep: Dictionary = engine.get_character_epistemic(ledger, "korvin_varga")
	assert_true((korvin_ep.get("facts", []) as Array).has("Stratum III ironvein survey confirmed."))
	assert_false((korvin_ep.get("rumors", []) as Array).has("Stratum III ironvein survey confirmed."), "Facts must never leak into rumors")
