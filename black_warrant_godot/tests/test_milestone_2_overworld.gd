extends GutTest
## Milestone 2 Overworld GUT Suite:
## - 60-second simulated travel (blackthorne_keep -> greybridge -> valedorn_city)
## - 50+ AI parties in WorldPartySim with 0 stuck parties
## - Grain/wage tick verification
## - SAVE_VERSION = 6 round-trip persistence

func test_60s_simulated_travel_and_grain_wage_ticks() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	CampaignState.player_location_id = "blackthorne_keep"
	CampaignState.march_target_id = ""
	CampaignState.march_progress = 0.0
	CampaignState.active_march_path.clear()
	var grain_start: int = CampaignState.winter_grain_t
	var sm_start: int = CampaignState.treasury_sm

	# March leg 1: blackthorne_keep -> greybridge
	CampaignState.command_march_to("greybridge")
	assert_eq(CampaignState.speed, 1, "Marching from pause auto-engages 1x travel speed")

	var sim_sec: float = 0.0
	while not CampaignState.march_target_id.is_empty() and sim_sec < 30.0:
		if CampaignState.speed == 0:
			CampaignState.speed = 1
		CampaignState.step_living_world(0.25)
		sim_sec += 0.25
	assert_eq(CampaignState.player_location_id, "greybridge", "Leg 1 must arrive at Greybridge")

	# March leg 2: greybridge -> valedorn_city
	CampaignState.command_march_to("valedorn_city")
	while not CampaignState.march_target_id.is_empty() and sim_sec < 60.0:
		if CampaignState.speed == 0:
			CampaignState.speed = 1
		CampaignState.step_living_world(0.25)
		sim_sec += 0.25

	assert_eq(CampaignState.player_location_id, "valedorn_city", "Eldar must arrive cleanly at Valedorn City within 60s simulated travel")
	assert_lt(CampaignState.winter_grain_t, grain_start, "Overworld travel must consume winter grain")
	assert_ne(CampaignState.treasury_sm, sm_start, "Daily tax/wage ticks must update treasury during multi-day march")

	CampaignState.deserialize_state(backup)


func test_world_party_sim_50_plus_parties_zero_stuck_and_save_v6() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var sim_script: GDScript = load("res://src/overworld/world_party_sim.gd") as GDScript
	assert_not_null(sim_script, "world_party_sim.gd must exist and compile")
	var sim: Node = sim_script.new() as Node
	var positions: Dictionary = {}
	for sid_v: Variant in Vault.settlements_by_id.keys():
		var sid: String = str(sid_v)
		var s: Dictionary = Vault.settlements_by_id[sid] as Dictionary
		var wx: float = (float(s.get("nx", 0.5)) - 0.5) * 320.0
		var wz: float = (float(s.get("ny", 0.5)) - 0.5) * 160.0
		positions[sid] = Vector3(wx, 1.0, wz)

	sim.call("setup", positions, func(_x: float, _z: float) -> float: return 1.0)
	var parties: Array = sim.get("parties") as Array
	assert_gte(parties.size(), 50, "WorldPartySim must spawn 50+ autonomous AI parties")

	var start_pos: Array[Vector3] = []
	var start_prog: Array[float] = []
	for p_v: Variant in parties:
		var p: Dictionary = p_v as Dictionary
		start_pos.append(p.get("world_pos", Vector3.ZERO) as Vector3)
		start_prog.append(float(p.get("progress", 0.0)))

	for _i: int in range(3):
		sim.call("step_simulation", 0.25, Vector3.ZERO, false)

	var stuck_count: int = 0
	var after_parties: Array = sim.get("parties") as Array
	for idx: int in range(mini(start_pos.size(), after_parties.size())):
		var p_after: Dictionary = after_parties[idx] as Dictionary
		var end_p: Vector3 = p_after.get("world_pos", Vector3.ZERO) as Vector3
		var end_prog: float = float(p_after.get("progress", 0.0))
		if end_p.distance_to(start_pos[idx]) < 0.0001 and absf(end_prog - start_prog[idx]) < 0.0001:
			stuck_count += 1
	assert_eq(stuck_count, 0, "All 50+ AI parties must move without getting stuck")

	# SAVE_VERSION = 6 round-trip
	var serialized_parties: Array = sim.call("serialize_parties") as Array
	CampaignState.world_parties_state = serialized_parties
	var snap: Dictionary = CampaignState.serialize_state()
	assert_gte(int(snap.get("save_version", 0)), 6, "CampaignState must serialize with SAVE_VERSION = 6")

	CampaignState.world_parties_state = []
	assert_true(CampaignState.deserialize_state(snap), "SAVE_VERSION = 6 snapshot must deserialize cleanly")
	assert_eq(CampaignState.world_parties_state.size(), serialized_parties.size(), "world_parties_state must persist across SAVE_VERSION = 6 round-trip")

	var sim2: Node = sim_script.new() as Node
	sim2.call("setup", positions, func(_x: float, _z: float) -> float: return 1.0)
	sim2.call("deserialize_parties", CampaignState.world_parties_state)
	assert_eq((sim2.get("parties") as Array).size(), parties.size(), "Deserialized WorldPartySim must restore all AI parties")

	sim.free()
	sim2.free()
	CampaignState.deserialize_state(backup)
