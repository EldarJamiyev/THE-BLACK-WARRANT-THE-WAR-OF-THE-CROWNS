extends SceneTree
## res://tools/tests/verify_runtime_playtest.gd — Wave 0 Real-Runtime 4-Pillar Playtest Harness.
## Runs non-mocked Godot runtime checks across Keep3D, Duel3D, Battle3D, and Sandbox systems,
## recording every check as PASS/FAIL in structured JSON without crashing on Wave 0 stubs.
## Usage: godot --headless --path black_warrant_godot --script res://tools/tests/verify_runtime_playtest.gd [-- --json <path>]

var _checks: Array[Dictionary] = []
var _json_out_path: String = ""

func _init() -> void:
	var uargs: PackedStringArray = OS.get_cmdline_user_args()
	for i: int in range(uargs.size()):
		if uargs[i] == "--json" and i + 1 < uargs.size():
			_json_out_path = uargs[i + 1]
	call_deferred("_run_all")

func _record(pillar: String, check_id: String, passed: bool, detail: String, metrics: Dictionary = {}) -> void:
	_checks.append({"pillar": pillar, "id": check_id, "status": "PASS" if passed else "FAIL", "pass": passed, "detail": detail, "metrics": metrics})

func _run_all() -> void:
	await process_frame
	await physics_frame
	await _run_pillar_keep3d()
	await _run_pillar_duel3d()
	await _run_pillar_battle3d()
	await _run_pillar_sandbox()

	var rig_cls: GDScript = load("res://src/components/weapon_socket_rig.gd") as GDScript
	if rig_cls != null and rig_cls.has_method("clear_template_cache"):
		rig_cls.call("clear_template_cache")
	await process_frame

	var pass_cnt: int = 0
	for c: Dictionary in _checks:
		if bool(c.get("pass", false)): pass_cnt += 1
	var fail_cnt: int = _checks.size() - pass_cnt
	var json_str: String = JSON.stringify({"tool": "verify_runtime_playtest.gd", "total_checks": _checks.size(), "passed": pass_cnt, "failed": fail_cnt, "all_pass": fail_cnt == 0, "checks": _checks}, "  ")
	if not _json_out_path.is_empty():
		var f: FileAccess = FileAccess.open(_json_out_path, FileAccess.WRITE)
		if f != null:
			f.store_string(json_str); f.close()
	print("RUNTIME_PLAYTEST_JSON_BEGIN\n%s\nRUNTIME_PLAYTEST_JSON_END" % json_str)
	quit(0 if fail_cnt == 0 else 1)

func _aim_eldar(eldar: Node3D, pos: Vector3, yaw: float, pitch: float) -> void:
	eldar.position = pos
	eldar.set("_yaw", yaw)
	eldar.set("_pitch", pitch)
	(eldar.get("yaw_pivot") as Node3D).rotation.y = yaw
	(eldar.get("pitch_pivot") as Node3D).rotation.x = pitch
	eldar.call("_update_interaction_ray")

func _run_pillar_keep3d() -> void:
	var keep_script: GDScript = load("res://scripts/keep_3d.gd") as GDScript
	if keep_script == null:
		_record("Keep3D", "keep_load", false, "Failed to load res://scripts/keep_3d.gd")
		return
	var keep: Node3D = keep_script.new() as Node3D
	root.add_child(keep)
	keep.call("enter_keep")
	await physics_frame
	await physics_frame

	var eldar: Node3D = keep.get("eldar") as Node3D
	var wt_node: Node3D = keep.get_node_or_null("WarTableInteract") as Node3D
	var lect_node: Node3D = keep.get_node_or_null("ArchiveLecternInteract") as Node3D
	if eldar != null and wt_node != null:
		var start_pos: Vector3 = eldar.position
		var target_pos: Vector3 = Vector3(wt_node.position.x, 0.028, wt_node.position.z + 1.85)
		for _s: int in range(30):
			var sd: Vector3 = target_pos - eldar.position
			sd.y = 0.0
			if sd.length() < 0.15: break
			eldar.set("velocity", sd.normalized() * 4.5); eldar.call("move_and_slide")
			await physics_frame
		_aim_eldar(eldar, target_pos, 0.0, -0.15)
		var focused: Node = eldar.get("_current_interactable") as Node
		var fname: String = focused.name if focused != null else ""
		var moved: float = Vector2(eldar.position.x - start_pos.x, eldar.position.z - start_pos.z).length()
		_record("Keep3D", "keep_war_table_walk", fname == "WarTableInteract" and moved > 1.0, "Focused='%s', walked=%.2fm" % [fname, moved], {"focused": fname, "walked_m": snappedf(moved, 0.01)})
	else:
		_record("Keep3D", "keep_war_table_walk", false, "Missing eldar or WarTableInteract")
	if eldar != null and lect_node != null:
		_aim_eldar(eldar, Vector3(lect_node.position.x + 2.0, 0.028, lect_node.position.z), PI * 0.5, -0.05)
		var far_t: Node = eldar.get("_current_interactable") as Node
		var far_hijack: bool = far_t != null and far_t.name == "ArchiveLecternInteract"
		_aim_eldar(eldar, Vector3(lect_node.position.x + 1.1, 0.028, lect_node.position.z), -PI * 0.5, -0.05)
		var back_t: Node = eldar.get("_current_interactable") as Node
		var back_hijack: bool = back_t != null and back_t.name == "ArchiveLecternInteract"
		_record("Keep3D", "keep_archive_lectern_cone_1_4m", (not far_hijack) and (not back_hijack), "far_2m_hijack=%s, back_facing_hijack=%s" % [str(far_hijack), str(back_hijack)], {"far_2m_hijack": far_hijack, "back_facing_hijack": back_hijack})
	else:
		_record("Keep3D", "keep_archive_lectern_cone_1_4m", false, "Missing eldar or ArchiveLecternInteract")
	keep.call("exit_keep"); keep.free()
	await process_frame
	var gs_cls: GDScript = load("res://src/core/game_settings.gd") as GDScript
	var tel_cls: GDScript = load("res://src/ui/telemetry_overlay.gd") as GDScript
	var has_show: bool = false
	if gs_cls != null:
		for p: Dictionary in gs_cls.get_script_property_list():
			if str(p.get("name", "")) == "show_telemetry": has_show = true; break
	if gs_cls == null or tel_cls == null or not has_show:
		_record("Keep3D", "keep_telemetry_show_telemetry_parity", false, "GameSettings missing `show_telemetry` property (currently uses `telemetry_enabled`)")
	else:
		var prev_v: bool = bool(gs_cls.get("show_telemetry"))
		gs_cls.set("show_telemetry", false)
		var tel: Control = tel_cls.new() as Control
		root.add_child(tel); await process_frame
		var ok_off: bool = (tel.visible == false)
		gs_cls.set("show_telemetry", true)
		var ev_node: Node = root.get_node_or_null("Events")
		if ev_node != null and ev_node.has_signal("telemetry_toggled"): ev_node.emit_signal("telemetry_toggled", true)
		await process_frame
		var ok_on: bool = (tel.visible == true)
		tel.free(); gs_cls.set("show_telemetry", prev_v)
		_record("Keep3D", "keep_telemetry_show_telemetry_parity", ok_off and ok_on, "off=%s, on=%s" % [str(ok_off), str(ok_on)])

func _run_pillar_duel3d() -> void:
	var vault_node: Node = root.get_node_or_null("Vault")
	var duel_script: GDScript = load("res://scripts/duel_3d.gd") as GDScript
	if duel_script == null or vault_node == null:
		_record("Duel3D", "duel_load", false, "Failed to load Duel3D or Vault")
		return
	var duel: Node3D = duel_script.new() as Node3D
	root.add_child(duel)
	duel.call("start_duel", {"opponent_id": "cedric_ravenshield", "opponent_name": "Marshal Cedric Ravenshield",
		"opponent_glb": str(vault_node.call("get_character_glb", "cedric_ravenshield")), "is_spar": true, "opponent_hp": 240.0})
	await physics_frame
	await physics_frame

	var eldar: Node3D = duel.get("eldar") as Node3D
	var eldar_combat: Object = eldar.get("combat_state") as Object if eldar != null else null
	var opp_combat: Object = duel.get("opp_combat") as Object
	var opp_rig: Node3D = duel.get("opp_rig") as Node3D
	if eldar_combat == null or opp_combat == null:
		_record("Duel3D", "duel_combat_objects", false, "Missing eldar.combat_state or opp_combat")
		duel.call("end_duel_and_hide")
		duel.free()
		return

	var dirs_ok: int = 0
	var hp0: float = float(opp_combat.get("hp"))
	for d_idx: int in range(4):
		eldar_combat.call("reset", 160.0, true)
		opp_combat.set("phase", DirectionalCombatState.CombatPhase.IDLE)
		if bool(eldar_combat.call("begin_chamber", d_idx)):
			eldar_combat.call("step", 0.20)
			if bool(eldar_combat.call("release_swing")):
				eldar_combat.call("step", 0.08)
				var dmg: float = float(eldar_combat.call("compute_strike_damage", 32.0, 1.5, d_idx))
				if float((opp_combat.call("evaluate_incoming_hit", d_idx, dmg, true) as Dictionary).get("damage", 0.0)) > 0.0:
					dirs_ok += 1
	var hp1: float = float(opp_combat.get("hp"))
	_record("Duel3D", "duel_4dir_attacks", dirs_ok == 4 and hp1 < hp0,
		"dirs_hit=%d/4, opp_hp=%.1f->%.1f" % [dirs_ok, hp0, hp1], {"dirs_hit": dirs_ok, "hp_delta": snappedf(hp0 - hp1, 0.1)})

	eldar_combat.call("reset", 160.0, true)
	var ch_ok: bool = bool(eldar_combat.call("begin_chamber", DirectionalCombatState.AttackDir.OVERHEAD))
	var feint_ok: bool = bool(eldar_combat.call("cancel_feint", true))
	var ph_f: int = int(eldar_combat.get("phase"))
	_record("Duel3D", "duel_feint_cancel", ch_ok and feint_ok and ph_f == DirectionalCombatState.CombatPhase.BLOCKING,
		"chamber=%s, feint=%s, phase=%d" % [str(ch_ok), str(feint_ok), ph_f])

	opp_combat.call("reset", 240.0, true)
	opp_combat.call("begin_block", DirectionalCombatState.AttackDir.LEFT)
	opp_combat.set("phase_time", 0.06)
	var pr: Dictionary = opp_combat.call("evaluate_incoming_hit", DirectionalCombatState.AttackDir.LEFT, 36.0, true) as Dictionary
	_record("Duel3D", "duel_timed_chamber_parry", str(pr.get("outcome", "")) == "perfect_parry" and float(pr.get("damage", 1.0)) <= 0.01,
		"outcome='%s', dmg=%.2f" % [str(pr.get("outcome", "")), float(pr.get("damage", -1.0))])

	opp_combat.call("reset", 240.0, true)
	opp_combat.set("stamina", 2.0)
	opp_combat.set("shield_hp", 4.0)
	opp_combat.call("begin_block", DirectionalCombatState.AttackDir.RIGHT)
	opp_combat.set("phase_time", 0.50)
	var gb: Dictionary = opp_combat.call("evaluate_incoming_hit", DirectionalCombatState.AttackDir.RIGHT, 42.0, true) as Dictionary
	var gb_st: bool = int(opp_combat.get("phase")) == DirectionalCombatState.CombatPhase.STAGGERED
	_record("Duel3D", "duel_stamina_guard_break", str(gb.get("outcome", "")) in ["guard_break", "guard_broken"] or gb_st,
		"outcome='%s', staggered=%s, stamina=%.1f" % [str(gb.get("outcome", "")), str(gb_st), float(opp_combat.get("stamina"))])

	opp_combat.set("hp", 0.0)
	for _f: int in range(60):
		await physics_frame
	var sw: Node3D = opp_rig.call("get_dropped_right_weapon") as Node3D if (opp_rig != null and opp_rig.has_method("get_dropped_right_weapon")) else null
	var sh: Node3D = opp_rig.call("get_dropped_left_weapon") as Node3D if (opp_rig != null and opp_rig.has_method("get_dropped_left_weapon")) else null
	var sw_rb: bool = sw != null and is_instance_valid(sw) and (sw is RigidBody3D)
	var sh_rb: bool = sh != null and is_instance_valid(sh) and (sh is RigidBody3D)
	var sw_y: float = sw.global_position.y if sw_rb else 99.0
	var sh_y: float = sh.global_position.y if sh_rb else 99.0
	var sw_up: float = absf(sw.global_transform.basis.y.normalized().dot(Vector3.UP)) if sw_rb else 1.0
	var sh_up: float = absf(sh.global_transform.basis.y.normalized().dot(Vector3.UP)) if sh_rb else 1.0
	_record("Duel3D", "duel_death_drop_physics", sw_rb and sh_rb and sw_y <= 0.22 and sh_y <= 0.22 and sw_up <= 0.35 and sh_up <= 0.35,
		"sword(rb=%s,y=%.3f,up=%.3f) shield(rb=%s,y=%.3f,up=%.3f)" % [str(sw_rb), sw_y, sw_up, str(sh_rb), sh_y, sh_up],
		{"sw_y": snappedf(sw_y, 0.001), "sw_up": snappedf(sw_up, 0.001), "sh_y": snappedf(sh_y, 0.001), "sh_up": snappedf(sh_up, 0.001)})
	if sw != null and is_instance_valid(sw):
		sw.free()
	if sh != null and is_instance_valid(sh):
		sh.free()
	duel.call("end_duel_and_hide")
	duel.free()
	await process_frame

func _run_pillar_battle3d() -> void:
	var battle_script: GDScript = load("res://scripts/battle_3d.gd") as GDScript
	if battle_script == null:
		_record("Battle3D", "battle_load", false, "Failed to load res://scripts/battle_3d.gd")
		return
	var battle: Node3D = battle_script.new() as Node3D
	root.add_child(battle)
	battle.call("start_battle", "Wave0 Audit Vanguard", "greybridge_arch")
	await physics_frame
	await physics_frame

	var eldar: Node3D = battle.get("player_eldar") as Node3D
	var mortuus: Node3D = battle.get("mortuus") as Node3D
	battle.call("set_hero_direct_mode", true)
	await physics_frame

	var mounted_ok: bool = false
	if eldar != null and mortuus != null:
		eldar.global_position = mortuus.global_position + Vector3(-1.2, 0.0, 0.0)
		mounted_ok = bool(battle.call("toggle_mount_mortuus"))
		await physics_frame
		mortuus.global_position = Vector3(14.0, float(battle.call("sample_walkable_height", 14.0, 9.0)) + 0.05, 9.0)
		mortuus.set("current_gait", 3)
		mortuus.set("current_speed", 7.0)
		var min_y_seen: float = 99.0
		for _rf: int in range(65):
			mortuus.set("velocity", Vector3(0.0, -2.5, -7.0))
			mortuus.call("move_and_slide")
			await physics_frame
			min_y_seen = minf(min_y_seen, mortuus.global_position.y)
		_record("Battle3D", "battle_mount_deep_river_stop", mounted_ok and min_y_seen >= -0.70,
			"mounted=%s, min_y=%.3fm (must be >= -0.70m)" % [str(mounted_ok), min_y_seen], {"min_y_m": snappedf(min_y_seen, 0.001)})
	else:
		_record("Battle3D", "battle_mount_deep_river_stop", false, "Missing player_eldar or mortuus")

	if mortuus != null and mounted_ok:
		mortuus.global_position = Vector3(0.0, float(battle.call("sample_walkable_height", 0.0, 6.0)) + 0.05, 6.0)
		mortuus.set("current_gait", 4)
		mortuus.set("current_speed", 9.8)
		var couch_ok: bool = bool(mortuus.call("toggle_couched_lance"))
		_record("Battle3D", "battle_couched_lance_over_9_5mps", couch_ok,
			"speed=9.8 m/s -> couched=%s (requires couching enabled > 9.5 m/s)" % [str(couch_ok)], {"speed_mps": 9.8, "couched": couch_ok})
		battle.call("toggle_mount_mortuus")
		await physics_frame
	else:
		_record("Battle3D", "battle_couched_lance_over_9_5mps", false, "Cannot test couching without mounted Mortuus")

	var soldiers_arr: Array = battle.get("soldiers") as Array
	var enemy_tgt: Node3D = null
	for sv: Variant in soldiers_arr:
		var s: Node3D = sv as Node3D
		if s != null and is_instance_valid(s) and not bool(s.get("is_dead")):
			var ud: Object = s.get("unit_data") as Object
			if ud != null and not bool(ud.get("friendly")):
				enemy_tgt = s
				break
	if eldar != null and enemy_tgt != null:
		eldar.call("select_combat_loadout", 2)
		var rctrl: Object = eldar.get("ranged_ctrl") as Object
		var hp0: float = float(enemy_tgt.get("hp"))
		var shot_ok: bool = false
		var gravity_arc: bool = false
		var hit_ok: bool = false
		if rctrl != null:
			rctrl.call("begin_aim")
			rctrl.set("aim_bloom_deg", 0.0)
			var origin_p: Vector3 = enemy_tgt.global_position + Vector3(0.0, 1.55, 2.4)
			var dir_p: Vector3 = ((enemy_tgt.global_position + Vector3(0.0, 1.52, 0.0)) - origin_p).normalized()
			var shot: Dictionary = rctrl.call("release_shot", origin_p, dir_p) as Dictionary
			shot_ok = not shot.is_empty()
			if shot_ok:
				battle.call("_on_player_bolt_fired", origin_p, dir_p * RangedWeaponController.BOLT_SPEED, float(shot.get("damage", 32.0)))
				var active_bolts: Array = battle.get("_active_bolts") as Array
				var vy0: float = (active_bolts[0] as Dictionary)["vel"].y if not active_bolts.is_empty() else 0.0
				for _bf: int in range(20):
					battle.call("_step_active_bolts", 0.012)
					active_bolts = battle.get("_active_bolts") as Array
					if not active_bolts.is_empty() and float((active_bolts[0] as Dictionary)["vel"].y) < vy0 - 0.05:
						gravity_arc = true
				hit_ok = float(enemy_tgt.get("hp")) < hp0
		eldar.call("select_combat_loadout", 0)
		_record("Battle3D", "battle_bow_parabolic_arc_hit", shot_ok and gravity_arc and hit_ok,
			"shot=%s, parabolic_gravity=%s, hit=%s (hp %.1f->%.1f)" % [str(shot_ok), str(gravity_arc), str(hit_ok), hp0, float(enemy_tgt.get("hp"))])
	else:
		_record("Battle3D", "battle_bow_parabolic_arc_hit", false, "Missing eldar or enemy soldier")

	var fmts: Array[String] = ["shieldwall", "loose", "wedge", "circle"]
	var grp_ok: bool = true
	for g_i: int in range(1, 5):
		battle.call("set_group_formation", fmts[g_i - 1], g_i)
		if str((battle.get("group_formations") as Dictionary).get(g_i, "")) != fmts[g_i - 1]:
			grp_ok = false
	var vat_node: Node = null
	for ch: Node in battle.get_children():
		if ch.get_script() != null and str((ch.get_script() as Script).resource_path).contains("vat_crowd_renderer"):
			vat_node = ch
			break
	var total_u: int = soldiers_arr.size() + ((vat_node.get("units") as Array).size() if (vat_node != null and vat_node.get("units") is Array) else 0)
	_record("Battle3D", "battle_formations_and_250_vat", grp_ok and vat_node != null and total_u >= 250,
		"groups_1_4_ok=%s, vat_wired=%s, total_units=%d (need >=250 with >=35m VAT LOD)" % [str(grp_ok), str(vat_node != null), total_u],
		{"groups_ok": grp_ok, "vat_wired": vat_node != null, "total_units": total_u})

	battle.call("end_battle_and_hide")
	battle.free()
	await process_frame

func _run_pillar_sandbox() -> void:
	var camp: Node = root.get_node_or_null("CampaignState")
	var vault_node: Node = root.get_node_or_null("Vault")
	if camp == null or vault_node == null:
		_record("Sandbox", "sandbox_autoloads", false, "Missing CampaignState or Vault autoload")
		return

	var econ: Object = camp.get("economy_sim") as Object
	if econ != null:
		var mk: Dictionary = econ.get("markets") as Dictionary
		if mk.is_empty():
			econ.call("initialize_markets", vault_node.get("settlements"))
			mk = econ.get("markets") as Dictionary
		var cheap_sid: String = ""; var cheap_p: int = 999999
		var high_sid: String = ""; var high_p: int = -1
		for sid_v: Variant in mk.keys():
			var sid: String = str(sid_v); var p: int = int(econ.call("get_price", sid, "grain"))
			if p < cheap_p: cheap_p = p; cheap_sid = sid
			if p > high_p: high_p = p; high_sid = sid
		var br: Dictionary = econ.call("buy_commodity", cheap_sid, "grain", 10, 50000) as Dictionary
		var sr: Dictionary = econ.call("sell_commodity", high_sid, "grain", 10) as Dictionary
		var profit: int = int(sr.get("revenue_sm", 0)) - int(br.get("cost_sm", 0))
		_record("Sandbox", "sandbox_trade_profit", bool(br.get("ok", false)) and bool(sr.get("ok", false)) and profit > 0, "buy %s@%d -> sell %s@%d, profit=%d SM" % [cheap_sid, cheap_p, high_sid, high_p, profit], {"profit_sm": profit})
	else:
		_record("Sandbox", "sandbox_trade_profit", false, "CampaignState.economy_sim is null")
	var smith: Object = camp.get("smithing_sys") as Object
	if smith != null:
		var sm_r: Dictionary = smith.call("smelt_looted_weapon", 2) as Dictionary
		smith.call("smelt_looted_weapon", 2); smith.call("rest_daily_stamina")
		var f1: Dictionary = smith.call("forge_custom_weapon", "Short Audit Blade", "bld_arming", "grd_iron_cross", "grp_oak_wrap", "pml_wheel", 0.88) as Dictionary
		smith.call("rest_daily_stamina")
		var f2: Dictionary = smith.call("forge_custom_weapon", "Long Audit Blade", "bld_longsword", "grd_iron_cross", "grp_leather_cord", "pml_wheel", 1.18) as Dictionary
		var s1: Dictionary = (f1.get("weapon", {}) as Dictionary).get("stats", {}) as Dictionary
		var s2: Dictionary = (f2.get("weapon", {}) as Dictionary).get("stats", {}) as Dictionary
		var mut: bool = float(s2.get("reach_m", 0.0)) > float(s1.get("reach_m", 0.0)) and float(s2.get("cut_damage", 0.0)) > float(s1.get("cut_damage", 0.0))
		_record("Sandbox", "sandbox_smithing_smelt_forge", bool(sm_r.get("ok", false)) and bool(f1.get("ok", false)) and bool(f2.get("ok", false)) and mut, "smelt=%s, short(r=%.2f,dmg=%.0f) vs long(r=%.2f,dmg=%.0f)" % [str(sm_r.get("ok", false)), float(s1.get("reach_m", 0.0)), float(s1.get("cut_damage", 0.0)), float(s2.get("reach_m", 0.0)), float(s2.get("cut_damage", 0.0))])
	else:
		_record("Sandbox", "sandbox_smithing_smelt_forge", false, "CampaignState.smithing_sys is null")
	var ssim: Object = camp.get("siege_sim") as Object
	var s3d_cls: GDScript = load("res://src/battle/siege_3d.gd") as GDScript
	if ssim != null and s3d_cls != null:
		ssim.call("begin_siege", "frostspire_bastion", 260, 140, 8.0); ssim.call("queue_engine", "trebuchet"); ssim.call("queue_engine", "battering_ram")
		for _d: int in range(14): ssim.call("step_siege_day")
		var c_br: bool = bool(ssim.call("has_wall_breach"))
		var s3d: Node3D = s3d_cls.new() as Node3D
		root.add_child(s3d); s3d.call("start_siege_assault", "frostspire_bastion", ssim.call("get_status"))
		await physics_frame
		s3d.call("apply_wall_damage", "right", 1200.0); s3d.call("apply_wall_damage", "gate", 900.0)
		var br_cnt: int = int(s3d.call("get_breach_count")); var g_hp: float = float(s3d.get("gate_hp"))
		s3d.free(); await process_frame
		_record("Sandbox", "sandbox_siege_breach_and_gate", c_br and br_cnt >= 1 and g_hp <= 0.0, "camp_breached=%s, siege3d_breaches=%d, gate_hp=%.1f" % [str(c_br), br_cnt, g_hp])
	else:
		_record("Sandbox", "sandbox_siege_breach_and_gate", false, "Missing siege_sim or siege_3d.gd")

	var ksim: Object = camp.get("kingdom_sim") as Object
	if ksim != null:
		var inf0: float = float(ksim.get("clan_influence"))
		var vr: Dictionary = ksim.call("vote_policy", "frontier_watch_levy", true, 50.0) as Dictionary
		var inf1: float = float(ksim.get("clan_influence"))
		var pols: Array = ksim.get("active_policies") as Array
		_record("Sandbox", "sandbox_kingdom_policy_vote", bool(vr.get("passed", false)) and inf1 < inf0 and pols.has("frontier_watch_levy"),
			"passed=%s, influence=%.1f->%.1f, active=%s" % [str(vr.get("passed", false)), inf0, inf1, str(pols.has("frontier_watch_levy"))])
	else:
		_record("Sandbox", "sandbox_kingdom_policy_vote", false, "CampaignState.kingdom_sim is null")

	var dyn: Object = camp.get("dynasty_mgr") as Object
	var dyn_ok: bool = false
	if dyn != null:
		dyn.call("reset_canonical")
		dyn.call("seal_marriage", "aliya_jamiyeva", "Lady Aliya Jamiyeva", "governor")
		var child_id: String = str((dyn.call("record_childbirth", "Togrul the Younger") as Dictionary).get("id", ""))
		dyn.call("step_calendar_days", 18 * 365)
		dyn_ok = bool((dyn.call("transfer_clan_leadership", child_id) as Dictionary).get("ok", false)) and int(dyn.get("generation_number")) == 2
	var sv: int = int(camp.get("SAVE_VERSION"))
	var snap: Dictionary = camp.call("serialize_state") as Dictionary
	var r_ok: bool = bool(camp.call("deserialize_state", snap))
	var rt_eq: bool = JSON.stringify(snap) == JSON.stringify(camp.call("serialize_state"))
	_record("Sandbox", "sandbox_dynasty_and_save_v7", sv == 7 and r_ok and rt_eq and dyn_ok,
		"dynasty_ok=%s, SAVE_VERSION=%d (need 7), reload_ok=%s, roundtrip_equal=%s" % [str(dyn_ok), sv, str(r_ok), str(rt_eq)],
		{"dynasty_ok": dyn_ok, "save_version": sv, "roundtrip_equal": rt_eq})
