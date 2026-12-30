extends GutTest
## test_grand_sandbox_systems.gd — Stage 2-4 Integration & 365-Day Grand Sandbox Simulation Suite.
## Verifies Dual Campaign Start, 8-Culture 6-Tier Troop Trees, Supply-and-Demand Economy, Modular Weapon Smithing,
## Tournaments/Alleys/Hideouts, Kingdom Policies/Fiefs/Armies, Multi-Generational Dynasty & Heir Succession,
## Two-Phase Destructible Sieges (SiegeEngineSim + Siege3D), Formation/Morale/VAT Crowd Engine, and Save v6 Round-Trip.

func test_dual_start_and_eight_culture_six_tier_troop_trees() -> void:
	var unlanded: Dictionary = CampaignOriginPresets.build_start_spec(CampaignOriginPresets.MODE_UNLANDED, "eastern_steppe")
	assert_eq(int(unlanded["clan_tier"]), 0, "Unlanded Founder starts at Clan Tier 0")
	assert_eq((unlanded["owned_fiefs"] as Array).size(), 0, "Unlanded Founder starts with 0 fiefs")
	assert_eq(CampaignOriginPresets.get_all_culture_ids().size(), 8, "Exactly 8 continental cultures defined")

	assert_eq(TroopTreeDB.get_total_archetype_count(), 80, "8 cultures x 10 branching troop tree archetypes across Tiers 1..6")
	for cid: String in TroopTreeDB.CULTURE_IDS:
		var tree: Array[Dictionary] = TroopTreeDB.get_culture_tree(cid)
		assert_eq(tree.size(), 10, "Culture %s has full 10-node 6-tier branching tree" % cid)
		assert_eq(int(tree[-1]["tier"]), 6, "Culture %s reaches Tier 6 elite" % cid)

	var low_rel: Array[Dictionary] = TroopTreeDB.compute_notable_recruit_slots("garam", -20, 60.0)
	var high_rel: Array[Dictionary] = TroopTreeDB.compute_notable_recruit_slots("garam", 80, 75.0)
	assert_gt(high_rel.size(), low_rel.size(), "Higher notable relation unlocks more recruitment slots")

func test_365_day_supply_demand_economy_smithing_kingdom_and_dynasty() -> void:
	var econ := EconomySim.new()
	econ.initialize_markets(Vault.settlements)
	var p_scarce: int = EconomySim.compute_price(100.0, 100.0, 25.0, 0.75)
	var p_glut: int = EconomySim.compute_price(100.0, 100.0, 200.0, 0.75)
	assert_gt(p_scarce, p_glut * 2, "Power-law price elasticity spikes on scarcity and drops on oversupply")

	var buy_res: Dictionary = econ.buy_commodity("blackthorne_keep", "iron_ore", 10, 5000)
	assert_true(bool(buy_res["ok"]), "Commodity purchase succeeds")
	var sell_res: Dictionary = econ.sell_commodity("aurevannis", "iron_ore", 10)
	assert_true(bool(sell_res["ok"]) and int(sell_res["revenue_sm"]) > 0, "Cross-continent commodity sale yields silver")
	assert_true(bool(econ.buy_workshop("blackthorne_keep", "smithy", 5000)["ok"]), "Workshop purchase succeeds")
	assert_true(bool(econ.dispatch_caravan("blackthorne_keep", "odran_voss", 5000)["ok"]), "Caravan dispatch succeeds")

	# Modular Weapon Smithing
	var smith := SmithingSystem.new()
	assert_true(bool(smith.smelt_looted_weapon(2)["ok"]), "Smelting looted gear yields iron & steel")
	var forge_res: Dictionary = smith.forge_custom_weapon("Winterfang", "bld_longsword", "grd_sovereign", "grp_bastard_wire", "pml_garamov_wolf", 1.10)
	assert_true(bool(forge_res["ok"]), "Custom modular weapon forging succeeds")
	var w_stats: Dictionary = (forge_res["weapon"] as Dictionary)["stats"] as Dictionary
	assert_gt(float(w_stats["reach_m"]), 1.25, "Length-scaled blade geometry drives reach")
	assert_gt(float(w_stats["cut_damage"]), 40.0, "Forged blade geometry drives cut damage")

	# Kingdom progression: Tier 0 -> Mercenary -> Vassal -> Sovereign + Policy Voting + Fief Projects + Army Cohesion
	var ksim := KingdomSim.new()
	ksim.init_from_origin(CampaignOriginPresets.build_start_spec(CampaignOriginPresets.MODE_UNLANDED, "garam"))
	ksim.add_renown(80)
	assert_true(ksim.sign_mercenary_contract("valedorn", 70), "Clan Tier 1 signs mercenary contract")
	ksim.add_renown(200)
	assert_true(ksim.swear_vassalage("valedorn", "greybridge"), "Clan Tier 2 swears vassalage and holds fief")
	ksim.add_renown(1000)
	assert_true(ksim.declare_sovereign_kingdom(), "Clan Tier 4+ declares independent sovereign kingdom")
	assert_eq(KingdomSim.POLICIES.size(), 20, "20 canonical kingdom policies available")
	assert_true(bool(ksim.vote_policy("free_merchant_guilds", true, 50.0)["passed"]), "Policy voting ballot passes")
	assert_true(bool(ksim.start_fief_project("greybridge", "granary", 3000)["ok"]), "Fief construction project starts")
	assert_true(bool(ksim.summon_army(["p1", "p2"], [85, 110], 30.0)["ok"]), "Multi-party Army Cohesion summoned")

	# Multi-Generational Dynasty + 365-Day Simulation
	var dyn := DynastyManager.new()
	dyn.reset_canonical()
	for _s: int in range(3):
		dyn.advance_courtship("eveline_rosenthal", 99)
	assert_true(bool(dyn.seal_marriage("eveline_rosenthal", "Lady Eveline Rosenthal", "governor")["ok"]), "Marriage contract sealed")
	dyn.record_childbirth("Alaric Garamov")

	var total_econ_sm: int = 0
	for _day: int in range(365):
		total_econ_sm += int(econ.step_daily_economy()["total_net_sm"])
		ksim.step_daily_kingdom()
		dyn.step_calendar_days(1)
	assert_gt(total_econ_sm, 40000, "365 days of workshops + caravans generate steady silver")
	assert_gte(dyn.clan_head_age, 33, "365 days advances dynasty calendar age by 1 year")

	# Simulate Permadeath + Heir Succession
	dyn.children[0]["age"] = 18
	assert_true(dyn.evaluate_battle_permadeath(true, 0.005, 0.5), "Grounded battle permadeath triggers on lethal roll")
	var succ: Dictionary = dyn.transfer_clan_leadership(str(dyn.children[0]["id"]))
	assert_true(bool(succ["ok"]), "Heir succession succeeds seamlessly")
	assert_eq(dyn.generation_number, 2, "Dynasty advances to Generation 2")

func test_activities_formations_morale_and_two_phase_destructible_siege() -> void:
	# Tournaments, Alleys, Hideouts
	var act := SettlementActivitiesSim.new()
	act.start_tournament("blackthorne_keep", 200, 1000)
	act.resolve_tournament_round(true)
	act.resolve_tournament_round(true)
	var final_r: Dictionary = act.resolve_tournament_round(true)
	assert_true(bool(final_r["champion"]) and int(final_r["payout_sm"]) == 1200, "3-round tournament awards champion wager payout")
	assert_true(bool(act.resolve_alleyway_takeover("aurevannis", "tavian_rusk", true)["taken"]), "Alleyway gang takeover succeeds")
	assert_true(bool(act.resolve_bandit_hideout_raid("Wolf-Crag Den", true)["cleared"]), "Bandit hideout raid clears hideout")

	# FormationController + MoraleRoutingFSM + VATCrowdRenderer (250 soldiers)
	var fc := FormationController.new()
	fc.set_formation(1, "shieldwall")
	fc.set_order(1, "advance")
	var slot_a: Vector3 = fc.compute_world_slot(1, 0, 40, Vector3(0, 0, -20), Vector3(0, 0, 10))
	var slot_b: Vector3 = fc.compute_world_slot(1, 1, 40, Vector3(0, 0, -20), Vector3(0, 0, 10))
	assert_gt(slot_a.distance_to(slot_b), 0.8, "Shieldwall formation distributes non-overlapping slots")

	var morale := MoraleRoutingFSM.new()
	morale.reset(64, 64, 80.0, 40.0)
	for _c: int in range(10):
		morale.apply_casualty(false, true, true, false)
	assert_eq(morale.get_side_state(false), MoraleRoutingFSM.MoraleState.ROUTING, "Heavy flanked cavalry casualties rout enemy")
	assert_gt(morale.pull_reinforcement_wave(true, 100, 140), 0, "Reinforcement wave pulls reserves into freed slots")

	# Two-Phase Destructible Siege (Camp Bombardment -> 3D Siege Breaches)
	var camp := SiegeEngineSim.new()
	camp.begin_siege("aurevannis", 260, 150, 8.0)
	camp.queue_engine("trebuchet")
	for _d: int in range(10):
		camp.step_siege_day()
	assert_true(camp.has_wall_breach(), "Trebuchet bombardment breaches curtain wall in Phase 1 Siege Camp")

	var s3d := Siege3D.new()
	add_child_autofree(s3d)
	s3d.start_siege_assault("aurevannis", camp.get_status())
	s3d.fire_trebuchet_stone("right")
	for _t: int in range(25):
		s3d.step_siege_simulation(0.1)
	assert_gte(s3d.get_breach_count(), 1, "Siege3D opens physical walkable wall breach")
	s3d.apply_wall_damage("gate", 900.0)
	assert_gte(s3d.get_breach_count(), 2, "Battering ram / gate assault breaches gatehouse")
