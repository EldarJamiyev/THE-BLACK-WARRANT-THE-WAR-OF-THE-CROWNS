extends RefCounted
## res://tools/tests/playtest_wave8_warfare.gd — Wave 8 Non-Mocked Runtime Warfare Playtest Module.
## Called from verify_runtime_playtest.gd to expand checks from 23 -> 28.

static func run_checks(root: Window, record_cb: Callable) -> void:
	# (w8.1) 360-deg Horse Archery velocity inheritance + torso twist clamp
	var mount_vel := Vector3(0.0, 0.0, -10.5)
	var rel_v: Vector3 = ArcheryBallistics.compute_mounted_release_velocity(Vector3.FORWARD, 44.0, mount_vel)
	var clamped_back: float = ArcheryBallistics.clamp_mounted_upper_body_yaw(180.0, 0.0)
	var disp_g: float = ArcheryBallistics.compute_mounted_dispersion_deg(10.0, 0.85)
	var ha_ok: bool = rel_v.z < -54.0 and absf(clamped_back) <= 180.0 and disp_g > 0.25
	record_cb.call("Wave8", "wave8_horse_archery_velocity_inherit", ha_ok,
		"v_arrow=%.2f (expected <-54.0), twist=%.1f, disp=%.2f" % [rel_v.z, clamped_back, disp_g])

	# (w8.2) Braced-pike vs cavalry head-on counterplay
	var fc := FormationController.new()
	fc.set_formation(1, "shieldwall")
	var braced: bool = fc.is_group_braced_against_cavalry(1)
	var bp_hit: Dictionary = MountController3D.evaluate_braced_pike_impact(11.2, 0.92, braced)
	var bp_flank: Dictionary = MountController3D.evaluate_braced_pike_impact(11.2, -0.4, braced)
	var bp_ok: bool = bool(bp_hit["countered"]) and bool(bp_hit["rear_mount"]) and float(bp_hit["rider_unhorse_shock"]) > 20.0 and not bool(bp_flank["countered"])
	record_cb.call("Wave8", "wave8_braced_pike_counter", bp_ok,
		"braced=%s, front_counter=%s, shock=%.1f, flank_counter=%s" % [str(braced), str(bp_hit["countered"]), float(bp_hit["rider_unhorse_shock"]), str(bp_flank["countered"])])

	# (w8.3) Destructible shield shatter & embedded arrows
	var ds := DestructibleShield.new()
	ds.reset_shield(100.0)
	ds.embed_arrow(Vector3(0.1, 0.2, 0.0), Vector3.FORWARD)
	ds.embed_arrow(Vector3(-0.1, 0.1, 0.0), Vector3.FORWARD)
	var pre_arrows: int = ds.get_stuck_arrow_count()
	ds.apply_hit(45.0, "melee")
	var mid_state: String = ds.get_state_label()
	var fin: Dictionary = ds.apply_hit(80.0, "axe")
	var sh_ok: bool = pre_arrows == 2 and mid_state == "SCARRED" and ds.is_shattered() and int(fin["dropped_arrows"]) == 2 and ds.get_stuck_arrow_count() == 0
	record_cb.call("Wave8", "wave8_shield_shatter_and_arrows", sh_ok,
		"pre_arrows=%d, mid=%s, shattered=%s, dropped=%d" % [pre_arrows, mid_state, str(ds.is_shattered()), int(fin["dropped_arrows"])])

	# (w8.4) Diegetic 3D Command Wheel & Drag-Banner Formation Arrow
	var cw := CommandWheel3D.new()
	root.add_child(cw)
	cw.select_squad(3)
	var ord_s: String = cw.trigger_fkey_order(8)
	cw.begin_drag_banner(Vector3(-5.0, 0.0, 8.0))
	var metrics: Dictionary = cw.update_drag_banner(Vector3(7.0, 0.0, 8.0), 16)
	var committed: Dictionary = cw.commit_drag_banner()
	var cw_ok: bool = cw.get_squad_label() == "CAVALRY" and ord_s == "wedge" and float(metrics["width_m"]) >= 11.9 and int(metrics["ranks"]) >= 2 and not bool(committed["dragging"])
	cw.free()
	record_cb.call("Wave8", "wave8_command_wheel_drag_banner", cw_ok,
		"squad=%s, order=%s, width=%.1fm, ranks=%d" % ["CAVALRY", ord_s, float(metrics["width_m"]), int(metrics["ranks"])])

	# (w8.5) 350+ VAT crowd LOD boundary verification
	var vat_scr: GDScript = load("res://src/battle/vat_crowd_renderer.gd") as GDScript
	var vat_ok: bool = false
	var vat_total: int = 0
	if vat_scr != null:
		var vat: Node3D = vat_scr.new() as Node3D
		root.add_child(vat)
		vat.call("spawn_large_battle_crowd", 180, 180, "ashen")
		var arr: Variant = vat.get("units")
		vat_total = (arr as Array).size() if arr is Array else 0
		var near_r: float = float(vat.get("NEAR_RIG_RADIUS_M"))
		vat_ok = vat_total >= 350 and near_r >= 35.0
		vat.free()
	record_cb.call("Wave8", "wave8_350_vat_crowd_lod", vat_ok,
		"total_vat_units=%d (need >=350, NEAR_RIG_RADIUS_M>=35.0)" % vat_total)
