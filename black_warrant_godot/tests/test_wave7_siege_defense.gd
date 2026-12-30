extends GutTest
## GUT Suite — Wave 7 Sculpted Wave 6 PBR Siege Engine GLBs, Full Siege Defense Mode
## (Onager, Gatehouse Boiling Oil Cooldown, Ladder Repel, Victory Signal) & PhantomCamera Hooks.

func _count_banned_primitives(node: Node) -> int:
	var n: int = 0
	if node is MeshInstance3D:
		var m: Mesh = (node as MeshInstance3D).mesh
		if m is BoxMesh or m is CylinderMesh or m is SphereMesh or m is CapsuleMesh:
			n += 1
	for c: Node in node.get_children():
		n += _count_banned_primitives(c)
	return n

func test_wave6_sculpted_siege_glbs_loaded_with_zero_primitives() -> void:
	var s3d := Siege3D.new()
	add_child_autofree(s3d)
	assert_true(bool(s3d.loaded_engine_glbs["trebuchet"]), "siege_trebuchet.glb must load via ResourceLoader")
	assert_true(bool(s3d.loaded_engine_glbs["ram"]), "siege_battering_ram.glb must load via ResourceLoader")
	assert_true(bool(s3d.loaded_engine_glbs["tower"]), "siege_tower.glb must load via ResourceLoader")
	assert_eq(_count_banned_primitives(s3d), 0, "Siege3D tree must contain ZERO primitive Box/Cylinder/Sphere/Capsule meshes")

func test_siege_defense_onager_oil_cooldown_ladder_repel_and_victory() -> void:
	var s3d := Siege3D.new()
	add_child_autofree(s3d)
	watch_signals(s3d)

	var camp_state: Dictionary = {
		"settlement_id": "blackthorne_keep",
		"attacker_strength": 200,
		"wall_hp_left": 1000.0,
		"wall_hp_right": 1000.0,
		"gate_hp": 800.0
	}
	s3d.start_siege_defense(camp_state)
	assert_true(s3d.active)
	assert_true(s3d.defense_mode)
	assert_true(s3d.ladders_raised, "Defense mode starts with besieger ladders raised")
	var hp0: float = s3d.attacker_wave_hp

	# Defensive Onager fire damages besiegers & enters cooldown
	var on1: Dictionary = s3d.fire_defensive_onager(Vector3(0.0, 0.0, 14.0))
	assert_true(bool(on1["ok"]))
	assert_lt(s3d.attacker_wave_hp, hp0)
	var on2: Dictionary = s3d.fire_defensive_onager(Vector3(0.0, 0.0, 14.0))
	assert_false(bool(on2["ok"]), "Onager must respect cooldown")

	# Gatehouse Oil dump damages besiegers & enforces 12s cooldown
	var hp1: float = s3d.attacker_wave_hp
	var oil1: Dictionary = s3d.release_gatehouse_oil()
	assert_true(bool(oil1["ok"]))
	assert_lt(s3d.attacker_wave_hp, hp1)
	var oil2: Dictionary = s3d.release_gatehouse_oil()
	assert_false(bool(oil2["ok"]), "Gatehouse oil must enforce cooldown")

	# Repel both assault ladders
	var lr0: Dictionary = s3d.repel_ladder_climbers(0)
	var lr1: Dictionary = s3d.repel_ladder_climbers(1)
	assert_true(bool(lr0["ok"]))
	assert_eq(int(lr0["repelled"]), 4)
	assert_eq(int(lr1["repelled"]), 4)
	assert_eq(int(s3d.ladder_climbers[0]), 0)
	assert_eq(int(s3d.ladder_climbers[1]), 0)

	# Cooldown ticks down cleanly and final shot triggers victory signal
	s3d.step_siege_simulation(6.0)
	assert_almost_eq(s3d.onager_cd, 0.0, 0.01)
	var res: Dictionary = s3d.resolve_defense_counter_charge(true)
	assert_true(bool(res["victory"]))
	assert_false(s3d.active)
	assert_signal_emitted(s3d, "siege_completed")
	assert_signal_emitted(s3d, "siege_result_ready")

func test_phantom_camera_punch_safe_headless_degradation() -> void:
	var dummy := Node3D.new()
	add_child_autofree(dummy)
	assert_false(DestructibleFortification.trigger_phantom_punch(dummy, 0.5, "test"), "Safe no-op when no director exists")
