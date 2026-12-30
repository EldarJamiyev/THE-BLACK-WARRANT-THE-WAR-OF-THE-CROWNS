extends GutTest
## GUT Suite — Wave 3 Two-Phase Destructible Siege3D (Zero Primitive Stubs),
## SiegeCampSim Starvation/Bombardment/Sally-Out, and Multi-Round TournamentManager.

func _count_banned_primitives(node: Node) -> int:
	var n: int = 0
	if node is MeshInstance3D:
		var m: Mesh = (node as MeshInstance3D).mesh
		if m is BoxMesh or m is CylinderMesh or m is SphereMesh or m is CapsuleMesh:
			n += 1
	for c: Node in node.get_children():
		n += _count_banned_primitives(c)
	return n

func test_siege_camp_sim_engines_starvation_bombardment_and_sally() -> void:
	var camp := SiegeCampSim.new()
	var st0: Dictionary = camp.begin_siege("frostspire_bastion", 260, 140, 3.0, 2)
	assert_true(bool(st0["active"]))
	assert_eq(str(st0["settlement_id"]), "frostspire_bastion")
	assert_eq(int(st0["defender_ballistas"]), 2)
	assert_eq(int(st0["defender_onagers"]), 1)

	assert_true(camp.queue_engine("ballista"))
	assert_true(camp.queue_engine("trebuchet"))
	assert_false(camp.queue_engine("laser_cannon"))

	var sally_seen: bool = false
	for _d: int in range(12):
		var sd: Dictionary = camp.step_siege_day()
		if bool(sd.get("sally_out_recommended", false)):
			sally_seen = true
	assert_true(camp.has_wall_breach(), "Sustained trebuchet + ballista fire must breach walls")
	assert_gte(camp.get_breach_count(), 1)
	assert_lt(camp.defender_garrison, 140, "Starvation must deplete besieged garrison")
	assert_lt(camp.defender_ballistas + camp.defender_onagers, 3, "Counter-battery ballistas must crack defender artillery")
	assert_true(sally_seen or camp.defender_food_days <= 0.0)

	# Save/load round-trip preserves siege state cleanly
	var snap: Dictionary = camp.serialize()
	var camp2 := SiegeCampSim.new()
	camp2.deserialize(snap)
	assert_eq(camp2.target_settlement_id, "frostspire_bastion")
	assert_eq(camp2.get_breach_count(), camp.get_breach_count())
	assert_eq(camp2.defender_garrison, camp.defender_garrison)

	# Defender sally-out resolution
	var sally_res: Dictionary = camp.resolve_sally_out(true, 10, 25)
	assert_true(bool(sally_res["attacker_won"]))
	assert_true(bool(sally_res["siege_continues"]))

func test_siege_3d_zero_primitives_destruction_sleep_and_keep_stand() -> void:
	var camp := SiegeCampSim.new()
	camp.begin_siege("greybridge_fort", 240, 120, 6.0, 2)
	var s3d := Siege3D.new()
	add_child_autofree(s3d)
	s3d.start_siege_from_snapshot(camp.get_assault_state())

	# ZERO banned primitive meshes (BoxMesh/CylinderMesh/SphereMesh/CapsuleMesh) in entire Siege3D scene tree!
	assert_eq(_count_banned_primitives(s3d), 0, "Siege3D must contain ZERO primitive mesh stubs")

	# Raise ladders, fire ballistic trebuchet boulder, breach wall & gate
	assert_true(s3d.raise_siege_ladders())
	assert_true(s3d.ladders_raised)
	var shot: Dictionary = s3d.fire_trebuchet_stone("left")
	assert_false(shot.is_empty())
	assert_eq(s3d.trebuchet_shots.size(), 1)

	assert_true(s3d.apply_wall_damage("right", 1400.0))
	assert_true(s3d.apply_wall_damage("gate", 1200.0))
	assert_gte(s3d.get_breach_count(), 2)
	assert_gt(s3d.get_fracture_chunk_count(), 8, "Breaching wall & gate must spawn pre-fractured chunks")
	assert_true(s3d.active_breach_links.has("right_breach"))
	assert_true(s3d.active_breach_links.has("gate_breach"))

	# Step simulation past 2.0s so fracture chunks enter physics sleep
	for _i: int in range(30):
		s3d.step_siege_simulation(0.10)
	assert_eq(s3d.get_sleeping_chunk_count(), s3d.get_fracture_chunk_count(), "All fracture chunks must sleep after 2.0s")
	# Advance rolling siege tower to ramparts (0.06/s -> ~17s full push)
	for _j: int in range(180):
		s3d.step_siege_simulation(0.10)
	assert_true(s3d.drawbridge_lowered, "Rolling Siege Tower must lower drawbridge upon reaching ramparts")
	assert_true(s3d.active_breach_links.has("tower_drawbridge"))

	# Inner-keep last stand capture finishes assault
	watch_signals(s3d)
	assert_true(s3d.apply_keep_stand_damage(700.0))
	assert_true(s3d.keep_captured)
	assert_signal_emitted(s3d, "siege_completed")
	assert_signal_emitted(s3d, "siege_result_ready")

func test_tournament_manager_bracket_wagering_and_leaderboard() -> void:
	var tm := TournamentManager.new()
	var br: Dictionary = tm.start_tournament("blackthorne_keep", "cedric_ravenshield", 250, 2000, 99.0)
	assert_true(bool(br["active"]))
	assert_eq(str(br["round_name"]), "4v4 Melee")
	assert_gte(float(br["odds"]), 1.25)

	var spec0: Dictionary = tm.build_duel_entry_spec()
	assert_eq(int(spec0["team_size"]), 4)
	assert_true(bool(spec0["is_tournament"]))

	# Round 1: 4v4 -> 2v2
	var r1: Dictionary = tm.resolve_round(true)
	assert_false(bool(r1["champion"]))
	assert_eq(str(r1["next_round"]), "2v2 Pairs")
	var spec1: Dictionary = tm.build_duel_entry_spec()
	assert_eq(int(spec1["team_size"]), 2)
	assert_eq(str(spec1["loadout_right"]), "wpn_black_banner_halberd")

	# Round 2: 2v2 -> 1v1 Final
	var r2: Dictionary = tm.resolve_round(true)
	assert_eq(str(r2["next_round"]), "1v1 Championship Final")

	# Round 3: Championship Victory + wager payout + prize gear + leaderboard persistence
	var r3: Dictionary = tm.resolve_round(true, "Grand Duke Eldar Garamov")
	assert_true(bool(r3["champion"]))
	assert_gt(int(r3["payout_sm"]), 600)
	assert_eq(int(r3["renown_gain"]), 35)
	assert_true((r3["prize_item"] as Dictionary).has("name"))
	assert_eq(tm.tournaments_won, 1)

	var snap: Dictionary = tm.serialize()
	var tm2 := TournamentManager.new()
	tm2.deserialize(snap)
	assert_eq(tm2.tournaments_won, 1)
	assert_eq(tm2.total_winnings_sm, tm.total_winnings_sm)
	assert_gte(tm2.get_leaderboard().size(), 5)
