extends GutTest
## GUT Suite — Wave 8: 360-Deg Horse Archery, Braced-Pike Counterplay,
## Destructible Shields & Embedded Arrows, Boulder Shockwaves & Diegetic 3D Command Wheel.

func test_horse_archery_velocity_inheritance_and_twist_clamp() -> void:
	var v_mount := Vector3(0.0, 0.0, -10.5)
	var v_arrow: Vector3 = ArcheryBallistics.compute_mounted_release_velocity(Vector3.FORWARD, 46.0, v_mount)
	assert_almost_eq(v_arrow.z, -56.5, 0.05, "Galilean forward shot inherits full gallop speed")
	var v_back: Vector3 = ArcheryBallistics.compute_mounted_release_velocity(Vector3.BACK, 46.0, v_mount)
	assert_almost_eq(v_back.z, 35.5, 0.05, "Parthian rear shot subtracts gallop velocity")
	assert_almost_eq(ArcheryBallistics.clamp_mounted_upper_body_yaw(175.0, 0.0), 175.0, 0.1)
	assert_almost_eq(ArcheryBallistics.clamp_mounted_upper_body_yaw(-175.0, 0.0), -175.0, 0.1)
	assert_gt(ArcheryBallistics.compute_mounted_dispersion_deg(10.5, 0.5), ArcheryBallistics.compute_mounted_dispersion_deg(0.0, 1.0))

func test_braced_pike_counterplay_stops_mount_and_rears() -> void:
	var fc := FormationController.new()
	fc.set_formation(1, "shieldwall")
	assert_true(fc.is_group_braced_against_cavalry(1))
	fc.set_formation(1, "loose")
	fc.set_braced_posture(1, false)
	assert_false(fc.is_group_braced_against_cavalry(1))
	fc.set_braced_posture(1, true)
	assert_true(fc.is_group_braced_against_cavalry(1))

	var head_on: Dictionary = MountController3D.evaluate_braced_pike_impact(11.0, 0.90, true)
	assert_true(bool(head_on["countered"]))
	assert_true(bool(head_on["rear_mount"]))
	assert_true(bool(head_on["stop_momentum"]))
	assert_gt(float(head_on["rider_unhorse_shock"]), 25.0)
	assert_gt(float(head_on["horse_damage"]), 30.0)

	var flank: Dictionary = MountController3D.evaluate_braced_pike_impact(11.0, -0.35, true)
	assert_false(bool(flank["countered"]), "Flank charge must bypass braced-pike front")

func test_destructible_shield_states_embedded_arrows_and_shatter() -> void:
	var ds := DestructibleShield.new()
	ds.reset_shield(100.0)
	var cb_hits: Array[int] = [0]
	ds.shatter_callback = func(dropped: int) -> void: cb_hits[0] = dropped
	watch_signals(ds)

	assert_eq(ds.get_state_label(), "INTACT")
	ds.embed_arrow(Vector3(0.0, 0.2, 0.0), Vector3.FORWARD)
	ds.embed_arrow(Vector3(0.15, -0.1, 0.0), Vector3.FORWARD)
	assert_eq(ds.get_stuck_arrow_count(), 2)

	var r1: Dictionary = ds.apply_hit(45.0, "melee")
	assert_eq(str(r1["state_label"]), "SCARRED")
	var r2: Dictionary = ds.apply_hit(35.0, "melee")
	assert_eq(str(r2["state_label"]), "CRACKED")
	var r3: Dictionary = ds.apply_hit(40.0, "axe")
	assert_true(bool(r3["shattered_now"]))
	assert_true(ds.is_shattered())
	assert_eq(int(r3["dropped_arrows"]), 2)
	assert_eq(ds.get_stuck_arrow_count(), 0)
	assert_eq(cb_hits[0], 2, "Shatter callback must receive dropped arrow count")
	assert_signal_emitted(ds, "shield_shattered")

func test_command_wheel_drag_banner_and_commander_counters() -> void:
	var cw := CommandWheel3D.new()
	add_child_autofree(cw)
	watch_signals(cw)
	cw.open_wheel()
	assert_true(cw.is_open)
	cw.select_squad(4)
	assert_eq(cw.get_squad_label(), "HORSE ARCHERS")
	assert_eq(cw.trigger_fkey_order(6), "shieldwall")
	assert_signal_emitted(cw, "wheel_order_issued")

	cw.begin_drag_banner(Vector3(-6.0, 0.0, 5.0))
	var preview: Dictionary = cw.update_drag_banner(Vector3(6.0, 0.0, 5.0), 18)
	assert_almost_eq(float(preview["width_m"]), 12.0, 0.05)
	assert_gte(int(preview["ranks"]), 2)
	var committed: Dictionary = cw.commit_drag_banner()
	assert_false(bool(committed["dragging"]))
	assert_signal_emitted(cw, "drag_banner_committed")

	var cmd := BattleCommanderAI.new()
	var counter_sw: Dictionary = cmd.counter_player_formation("shieldwall", 1)
	assert_eq(str(counter_sw["horse_archer_order"]), "flank_shieldwall")
	assert_eq(str(counter_sw["reserve_order"]), "reinforce_breach")

func test_siege_boulder_shockwave() -> void:
	var b := RigidBody3D.new()
	add_child_autofree(b)
	b.global_position = Vector3(2.0, 0.5, 0.0)
	var res: Dictionary = DestructibleFortification.compute_boulder_shockwave(Vector3.ZERO, 6.0, 10.0, [b])
	assert_eq(int(res["affected_count"]), 1)
	assert_true(bool(res["scorch_decal"]))
