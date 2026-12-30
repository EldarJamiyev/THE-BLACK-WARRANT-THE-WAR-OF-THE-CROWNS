extends GutTest
## test_wave3_grand_sandbox.gd — Comprehensive Wave 3 Grand Sandbox Verification Suite:
## Dual-Start, 8-Culture 6-Tier Troop Trees, Economy/AI Caravans/Full Markets Serialization,
## Modular Smithing + Live Equip, Kingdom 20 Policies + Real AI Vassal Ballots,
## ArmyCohesionSim, Dynasty 365-Day Calendar Aging & Heir Succession, SAVE_VERSION=7 Migration,
## and zero-orphan UI instantiation across all 5 new Wave 3 screens.

func test_economy_ai_caravans_and_full_market_roundtrip() -> void:
	var econ := EconomySim.new()
	econ.initialize_markets(Vault.settlements)
	assert_gte(econ.markets.size(), 100, "EconomySim must initialize markets across all continental settlements")
	assert_gte(econ.ai_caravans.size(), 8, "EconomySim must spawn autonomous AI trade caravans")

	var p_low: int = EconomySim.compute_price(100.0, 100.0, 1000.0, 0.70)
	var p_high: int = EconomySim.compute_price(100.0, 100.0, 2.0, 0.70)
	assert_gte(p_low, 35, "Price elasticity must never drop below 0.35x base price")
	assert_lte(p_high, 320, "Price elasticity must never exceed 3.20x base price")

	for _d: int in range(180):
		econ.step_daily_economy(_d > 90)
	assert_gte(econ.completed_caravan_runs, 100, "Autonomous AI caravans must complete >= 100 trade runs within 180 days")

	var snap: Dictionary = econ.serialize()
	var mk_before: String = JSON.stringify(econ.markets)
	econ.markets.clear()
	econ.completed_caravan_runs = 0
	econ.deserialize(snap)
	assert_eq(JSON.stringify(econ.markets), mk_before, "EconomySim.markets must restore bit-identically after reload")
	assert_gte(econ.completed_caravan_runs, 100, "Completed caravan run count must survive serialization")

func test_smithing_equip_kingdom_ballots_army_cohesion_and_dynasty() -> void:
	var backup: Dictionary = CampaignState.serialize_state()

	# Modular Smithing + CampaignState.equip_forged_weapon persistence
	var smith: SmithingSystem = CampaignState.smithing_sys
	var sm: Dictionary = smith.smelt_looted_weapon(2)
	assert_true(bool(sm["ok"]), "Smelting looted gear succeeds")
	smith.rest_daily_stamina()
	var f_res: Dictionary = smith.forge_custom_weapon("Frostbite Edge", "bld_longsword", "grd_sovereign", "grp_bastard_wire", "pml_garamov_wolf", 1.15)
	assert_true(bool(f_res["ok"]), "Forging custom blade succeeds")
	var wid: String = str((f_res["weapon"] as Dictionary)["id"])
	var eq_res: Dictionary = CampaignState.equip_forged_weapon(wid)
	assert_true(bool(eq_res["ok"]), "CampaignState.equip_forged_weapon succeeds")
	assert_eq(str(CampaignState.get_equipped_forged_weapon().get("id", "")), wid, "Equipped forged blade must be readable by combat")

	# KingdomSim 20 policies + REAL AI vassal vote ballot + autonomous conflicts
	var ksim := KingdomSim.new()
	ksim.init_from_origin(CampaignOriginPresets.build_start_spec(CampaignOriginPresets.MODE_CANONICAL, "garam"))
	assert_eq(KingdomSim.POLICIES.size(), 20, "KingdomSim exposes all 20 canonical statutes")
	var inf0: float = ksim.clan_influence
	var ballot: Dictionary = ksim.vote_policy("frontier_watch_levy", true, 50.0)
	assert_true(bool(ballot["passed"]), "Policy ballot passes with sovereign support")
	assert_lt(ksim.clan_influence, inf0, "Policy voting consumes Clan Influence")
	assert_true(ballot.has("vassal_votes"), "Ballot returns itemized AI vassal votes")
	assert_eq((ballot["vassal_votes"] as Array).size(), KingdomSim.COUNCIL_VASSALS.size(), "All council vassals cast votes")
	assert_true(ballot.has("yes_votes") and ballot.has("no_votes"), "Ballot exposes yes/no totals")

	var war_total: int = 0
	for d: int in range(1, 366):
		war_total += ksim.step_autonomous_conflicts(d).size()
	assert_gte(war_total, 10, "365 days of autonomous polity simulation produces >= 10 wars/sieges/treaties")

	# ArmyCohesionSim lifecycle + speed modifier
	var army := ArmyCohesionSim.new()
	var f_army: Dictionary = army.form_army("eldar_garamov", [
		{"id": "p1", "name": "Black Banner", "strength": 200, "distance_km": 0.0},
		{"id": "p2", "name": "Frostgate Watch", "strength": 85, "distance_km": 20.0}
	])
	assert_true(bool(f_army["ok"]), "ArmyCohesionSim forms multi-party army")
	assert_eq(army.get_total_strength(), 285, "Army strength sums member parties")
	assert_lt(army.get_speed_penalty_mult(), 1.0, "Larger combined armies incur mild march speed drag")
	var coh_after_day: float = float(army.step_daily_cohesion()["cohesion"])
	assert_lt(coh_after_day, 100.0, "Daily army tick drains cohesion")
	assert_gt(army.boost_cohesion(20.0), coh_after_day, "Boosting cohesion restores readiness")

	# Dynasty 365-day calendar aging (+1 year) + permadeath toggle + heir succession
	var dyn := DynastyManager.new()
	dyn.reset_canonical()
	assert_eq(DynastyManager.DAYS_PER_YEAR, 365, "Dynasty calendar year equals 365 days")
	dyn.set_permadeath_enabled(false)
	assert_false(dyn.evaluate_battle_permadeath(true, 0.0, 0.0), "Disabling permadeath prevents battle death")
	dyn.set_permadeath_enabled(true)
	dyn.seal_marriage("aliya_jamiyeva", "Lady Aliya Jamiyeva", "governor")
	var child_id: String = str(dyn.record_childbirth("Alaric Garamov")["id"])
	assert_true(dyn.apply_education_milestone(child_id, "Winter Logistics"), "Education milestone attaches trait")
	dyn.step_calendar_days(365)
	assert_eq(dyn.clan_head_age, 33, "365 simulated days ages clan head by exactly +1 year")
	dyn.step_calendar_days(17 * 365)
	var succ: Dictionary = dyn.transfer_clan_leadership(child_id)
	assert_true(bool(succ["ok"]), "Heir succession succeeds after coming of age")
	assert_eq(dyn.generation_number, 2, "Dynasty increments to Generation 2")

	# SAVE_VERSION=7 backward-compatible migration from v6 snapshot
	assert_eq(CampaignState.SAVE_VERSION, 7, "CampaignState SAVE_VERSION must equal 7")
	var v6_snap: Dictionary = CampaignState.serialize_state()
	v6_snap["save_version"] = 6
	v6_snap.erase("army_cohesion_sim")
	assert_true(CampaignState.deserialize_state(v6_snap), "v6 save must migrate cleanly into SAVE_VERSION=7")
	assert_eq(int(CampaignState.serialize_state()["save_version"]), 7, "Re-saved migrated state emits SAVE_VERSION=7")

	CampaignState.deserialize_state(backup)

func test_wave3_troop_db_and_ui_screens_zero_orphans() -> void:
	assert_eq(TroopTreeDB.get_total_archetype_count(), 80, "8 cultures x 10 archetypes = 80 troop definitions")
	var roster: Array[Dictionary] = TroopTreeDB.create_default_roster_for_culture("eastern_steppe", 10)
	assert_eq(TroopTreeDB.get_total_troop_count(roster), 10, "Default culture roster sums count accurately")
	assert_gt(TroopTreeDB.compute_daily_wages(roster), 0, "TroopTreeDB computes positive daily wages")

	var screens: Array[Control] = [
		TroopTreeViewer.new(),
		SettlementMarketUI.new(),
		Smithy3DScreen.new(),
		KingdomCouncilUI.new(),
		DynastyTreeUI.new()
	]
	for scr: Control in screens:
		add_child(scr)
		assert_gt(scr.get_child_count(), 0, "Wave 3 UI screen must populate child controls cleanly: %s" % scr.get_class())
		scr.free()
	assert_no_new_orphans("All 5 Wave 3 UI screens must tear down with zero orphan nodes")
