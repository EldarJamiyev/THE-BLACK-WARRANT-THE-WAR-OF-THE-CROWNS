extends GutTest
## GUT Suite — Wave 2 Physics Combat, Ballistic Archery, Mounted Warfare,
## Micro-Duel AI, Macro-Battle Commander AI, Formations, Morale Routing & Water Barriers.

func test_directional_combat_speed_bonus_sweetspot_and_chamber_parry() -> void:
	var cs := DirectionalCombatState.new()
	cs.reset(160.0, true)
	var d_slow: float = cs.compute_strike_damage(30.0, 0.0, DirectionalCombatState.AttackDir.RIGHT, 0.85)
	var d_fast: float = cs.compute_strike_damage(30.0, 6.0, DirectionalCombatState.AttackDir.RIGHT, 1.18)
	assert_gt(d_fast, d_slow * 1.9, "Velocity bonus + sweetspot tip must sharply amplify strike damage")
	assert_almost_eq(DirectionalCombatState.compute_sweetspot_multiplier(0.75), DirectionalCombatState.SWEETSPOT_PEAK_MULT, 0.01)

	# Chamber-parry reverses momentum within 0.18s window
	assert_true(cs.begin_chamber(DirectionalCombatState.AttackDir.LEFT))
	cs.step(0.08)
	assert_true(cs.is_in_chamber_parry_window())
	var cp: Dictionary = cs.evaluate_incoming_hit(DirectionalCombatState.AttackDir.LEFT, 36.0, true)
	assert_eq(str(cp["outcome"]), "chamber_parry")
	assert_true(bool(cp["momentum_reversed"]))
	assert_almost_eq(float(cp["damage"]), 0.0, 0.01)
	assert_gt(cs.recoil_impulse.length(), 0.1, "Chamber parry must populate directional recoil vector")

	# Kick guard-break reuses stamina posture break cleanly
	cs.reset(160.0, true)
	assert_true(cs.trigger_kick_guard_break())
	assert_eq(cs.phase, DirectionalCombatState.CombatPhase.BASHING)

func test_hit_feel_director_hitstop_trauma_and_flat_drop_settling() -> void:
	var hf := HitFeelDirector.new()
	add_child_autofree(hf)
	var hs_min: float = HitFeelDirector.compute_hitstop_duration(0.0)
	var hs_max: float = HitFeelDirector.compute_hitstop_duration(1.0)
	assert_almost_eq(hs_min, 0.035, 0.001, "Minimum hit-stop must be 35ms")
	assert_almost_eq(hs_max, 0.055, 0.001, "Maximum hit-stop must be 55ms")
	var triggered: float = hf.trigger_hitstop(0.6)
	assert_between(triggered, 0.035, 0.055)
	assert_true(hf.consume_hitstop(0.02))
	assert_true(hf.consume_hitstop(0.05))
	assert_false(hf.consume_hitstop(0.01), "Hit-stop must expire cleanly")

	hf.apply_trauma(0.5, Vector3.LEFT)
	assert_almost_eq(hf.get_trauma_shake_intensity(), 0.25, 0.01, "Trauma shake must follow trauma^2 curve")
	var disp: Vector3 = hf.step_camera_trauma(0.016)
	assert_gt(disp.length(), 0.0, "Active trauma must emit non-zero camera shake offset")
	assert_lt(hf.camera_trauma, 0.5, "Trauma must decay smoothly over time")

	# Dropped weapon RigidBody3D settling constraint (y <= 0.22m, abs(up_dot) <= 0.35)
	var rb := RigidBody3D.new()
	add_child_autofree(rb)
	rb.global_position = Vector3(0.0, 0.85, 0.0)
	HitFeelDirector.settle_dropped_weapon_body(rb, 0.0)
	assert_lte(rb.global_position.y, HitFeelDirector.MAX_DROP_Y_M)
	assert_lte(absf(rb.global_transform.basis.y.normalized().dot(Vector3.UP)), HitFeelDirector.MAX_DROP_UP_DOT)
	assert_true(TransformOracle.is_valid_orthonormal_basis(rb.global_transform.basis, 0.001))

func test_archery_ballistics_drag_zones_fatigue_and_crossbow_reload() -> void:
	var p0 := Vector3(0.0, 1.8, 0.0)
	var v0 := Vector3(0.0, 2.0, -45.0)
	var s1: Dictionary = ArcheryBallistics.integrate_step(p0, v0, 0.10)
	var v1: Vector3 = s1["vel"] as Vector3
	assert_lt(v1.length(), v0.length(), "Quadratic drag must slow projectile speed")
	assert_lt(v1.y, v0.y, "Gravity must curve velocity downward")

	var head_p: Dictionary = ArcheryBallistics.evaluate_projectile_hit(1.65, 0.0, 42.0, 40.0, 42.0, "plate", 0.70)
	var torso_p: Dictionary = ArcheryBallistics.evaluate_projectile_hit(1.15, 0.0, 42.0, 40.0, 42.0, "plate", 0.70)
	var limb_p: Dictionary = ArcheryBallistics.evaluate_projectile_hit(0.40, 0.0, 42.0, 40.0, 42.0, "plate", 0.70)
	assert_eq(str(head_p["zone"]), "head")
	assert_gt(float(head_p["damage"]), float(torso_p["damage"]))
	assert_lt(float(limb_p["damage"]), float(torso_p["damage"]))

	var unarmored_torso: Dictionary = ArcheryBallistics.evaluate_projectile_hit(1.15, 0.0, 42.0, 40.0, 42.0, "unarmored", 0.2)
	assert_lt(float(torso_p["damage"]), float(unarmored_torso["damage"]), "Plate armor must mitigate projectile damage")

	# Over-held bow fatigue sway + crossbow crank-reload mobility penalty
	assert_eq(ArcheryBallistics.compute_fatigue_sway(1.0, true), Vector2.ZERO)
	assert_gt(ArcheryBallistics.compute_fatigue_sway(3.8, true).length(), 0.2, "Over-holding warbow must induce fatigue sway")
	assert_lt(ArcheryBallistics.compute_draw_fov_offset(0.72, true), -5.0, "Full draw must apply FOV zoom")

	var rc := RangedWeaponController.new()
	rc.reset(12, RangedWeaponController.WeaponKind.CROSSBOW)
	rc.begin_aim()
	assert_lt(rc.get_move_speed_multiplier(), 0.85)
	var shot: Dictionary = rc.release_shot(Vector3.ZERO, Vector3.FORWARD)
	assert_false(shot.is_empty())
	assert_eq(rc.phase, RangedWeaponController.RangedPhase.RELOADING)
	assert_almost_eq(rc.get_move_speed_multiplier(), ArcheryBallistics.CROSSBOW_RELOAD_MOVE_MULT, 0.01)
	var added: int = rc.resupply_quiver(5)
	assert_eq(added, 1)
	assert_eq(rc.ammo, 12)

func test_projectile_pool_reuse_and_sticking() -> void:
	var pool := ProjectilePool.new()
	pool.initial_pool_size = 8
	add_child_autofree(pool)
	assert_eq(pool.get_pool_capacity(), 8)
	for i: int in range(10):
		pool.spawn_projectile(Vector3(0.0, 1.5, 0.0), Vector3(0.0, 1.0, -30.0), 42.0, true, 0.5)
	assert_eq(pool.get_total_fired(), 10)
	assert_eq(pool.get_total_reused(), 2, "Ring buffer pool must reuse slots once capacity fills")
	pool.stick_projectile(0, "shield", Vector3(1.0, 1.2, -2.0))
	assert_eq(pool.get_stuck_count(), 1)
	pool.step_all(0.05)
	assert_eq(pool.get_active_count(), 8)
	pool.clear_all()
	assert_eq(pool.get_active_count(), 0)

func test_water_ford_physics_mount_thresholds_and_foliage_fade() -> void:
	var wf := WaterFordPhysics.new()
	wf.configure_river(0.0, 4.6, 9.6)
	assert_false(wf.is_deep_water_blocked(Vector3(0.0, -1.5, 2.0)), "Bridge deck must stay dry & passable")
	assert_true(wf.is_shallow_ford(Vector3(14.0, -0.45, 0.0)), "Depth 0.45m must classify as shallow ford")
	assert_almost_eq(wf.get_drag_multiplier(Vector3(14.0, -0.45, 0.0)), 0.65, 0.01, "Shallow ford must apply 35% drag")
	assert_true(wf.is_deep_water_blocked(Vector3(14.0, -0.85, 0.0)), "Depth > 0.70m must trigger deep-water barrier")
	var clamped: Dictionary = wf.clamp_actor_position(Vector3(14.0, -1.10, 0.0), Vector3(14.0, 0.15, 7.0))
	assert_true(bool(clamped["blocked"]))
	assert_gte((clamped["pos"] as Vector3).y, -0.70)

	# Foliage fade within 1.2m of Camera3D
	assert_lt(WaterFordPhysics.compute_foliage_alpha(0.6), 0.7)
	assert_almost_eq(WaterFordPhysics.compute_foliage_alpha(1.5), 1.0, 0.001)

	# Mount trample & couched lance thresholds
	assert_almost_eq(MountController3D.TRAMPLE_MIN_SPEED, 7.5, 0.01)
	assert_almost_eq(MountController3D.COUCH_MIN_SPEED, 9.5, 0.01)

func test_duel_tactical_ai_tiers_block_match_and_feints() -> void:
	var ai_elite := DuelTacticalAI.new()
	var ai_levy := DuelTacticalAI.new()
	ai_elite.configure_for_opponent("cedric_ravenshield", true, 42)
	ai_levy.configure_for_opponent("ashen_levy_raider", false, 42)
	assert_eq(ai_elite.get_reaction_delay_ms(), 160)
	assert_eq(ai_levy.get_reaction_delay_ms(), 320)

	var p_cs := DirectionalCombatState.new()
	var a_cs := DirectionalCombatState.new()
	p_cs.reset(160.0, true)
	a_cs.reset(220.0, true)
	p_cs.begin_chamber(DirectionalCombatState.AttackDir.OVERHEAD)
	var out: Dictionary = {}
	for _i: int in range(16):
		out = ai_elite.step_decision(0.02, a_cs, p_cs, 2.0, Vector3.BACK)
	assert_eq(a_cs.phase, DirectionalCombatState.CombatPhase.BLOCKING, "Elite AI must reactively block telegraphed overhead")
	assert_eq(a_cs.block_dir, DirectionalCombatState.AttackDir.OVERHEAD)
	assert_true(out.has("move_vel"))

	# Passive blocking player triggers AI shield-bash punish
	a_cs.reset(220.0, true)
	p_cs.reset(160.0, true)
	p_cs.stamina = 15.0
	p_cs.begin_block(DirectionalCombatState.AttackDir.LEFT)
	ai_elite._decision_timer = 0.0
	ai_elite.step_decision(0.02, a_cs, p_cs, 1.8, Vector3.BACK)
	assert_eq(a_cs.phase, DirectionalCombatState.CombatPhase.BASHING, "AI must shield-bash low-stamina blocking players")

func test_battle_commander_ai_watchdog_formations_and_morale() -> void:
	var cmd := BattleCommanderAI.new()
	var plan: Dictionary = cmd.evaluate_battlefield(true, 90.0, 70.0, Vector3(0.0, 2.0, -14.0), Vector3(0.0, 0.2, 4.0), 10, 10)
	assert_gt(float(plan["morale_ratio"]), 1.1)
	assert_gt(float(plan["elevation_advantage"]), 0.2)
	var inf_z: float = (plan["infantry_anchor"] as Vector3).z
	var arch_z: float = (plan["archer_anchor"] as Vector3).z
	assert_lt(arch_z, inf_z, "Archers must be stationed behind advancing Shieldwall")

	var res_plan: Dictionary = cmd.evaluate_battlefield(false, 80.0, 70.0, Vector3(0.0, 0.0, 10.0), Vector3(0.0, 0.0, -10.0), 5, 10)
	assert_true(bool(res_plan["reserves_committed"]))
	assert_eq(str(res_plan["infantry_order"]), "charge")

	# Anti-freeze watchdog detects motionless north-bank bot after >1.4s
	var wd_hit: Dictionary = {}
	for _s: int in range(18):
		wd_hit = cmd.step_anti_freeze_watchdog(0.10, 7, Vector3(0.0, 0.0, -14.0), true, false, Vector3.ZERO)
	assert_gte(cmd.anti_freeze_nudges, 1, "Watchdog must nudge stalled north-bank unit")
	assert_false(wd_hit.is_empty())

	# Formations & Morale routing shocks
	var fc := FormationController.new()
	fc.set_formation(1, "shieldwall")
	fc.set_formation(2, "loose")
	fc.set_formation(3, "wedge")
	fc.set_formation(4, "square")
	fc.set_order(1, "hold")
	fc.set_fire_at_will(2, false)
	fc.set_mounted_order(3, true)
	assert_eq(str(fc.group_formations[4]), "square")
	assert_false(bool(fc.group_fire_at_will[2]))

	var mf := MoraleRoutingFSM.new()
	mf.reset(0, 0, 88.0, 60.0)
	mf.apply_casualty(false, true, true, true)
	assert_lte(mf.enemy_morale, MoraleRoutingFSM.SHAKEN_THRESHOLD)
	mf.apply_casualty(false, true, true, false)
	assert_eq(mf.get_side_state(false), MoraleRoutingFSM.MoraleState.ROUTING)
	mf.apply_rally_horn(false)
	assert_gt(mf.enemy_morale, MoraleRoutingFSM.ROUT_THRESHOLD)
