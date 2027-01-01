class_name BattleCombatLoop
extends RefCounted
## BattleCombatLoop — Extracted Melee, Mounted, Ballistic & Battle-Tick Logic for Battle3D.
## Handles Eldar swing/bash/intercept, Mortuus trample/couched lance, swept-cylinder bolt physics,
## manual volleys, AI anti-freeze watchdog stepping, and BattleResult finalization.

static func intercept_eldar_damage(battle: Node3D, amount: float, attacker_pos: Vector3) -> Dictionary:
	var player_eldar: EldarController = battle.get("player_eldar") as EldarController
	if not bool(battle.get("_hero_direct_mode")) or player_eldar == null or not player_eldar.active_control:
		return {"handled": false}
	var fwd: Vector3 = -Basis(Vector3.UP, player_eldar._yaw).z
	var frontal: bool = true
	if attacker_pos != Vector3.INF:
		var to_att: Vector3 = attacker_pos - player_eldar.global_position
		to_att.y = 0.0
		if to_att.length_squared() > 0.01:
			frontal = fwd.dot(to_att.normalized()) > 0.05
	var res: Dictionary = player_eldar.combat_state.evaluate_incoming_hit(DirectionalCombatState.AttackDir.RIGHT, amount, frontal)
	var outcome: String = str(res.get("outcome", "hit"))
	var spark_p: Vector3 = player_eldar.global_position + Vector3(0.0, 1.25, 0.0) + fwd * 0.55
	var vfx_pool: VfxPool = battle.get("vfx_pool") as VfxPool
	if outcome == "perfect_parry":
		battle.set("_hitstop_timer", 0.035)
		player_eldar.add_camera_shake(0.28)
		if player_eldar.fps_viewmodel != null:
			player_eldar.fps_viewmodel.trigger_parry_punch()
		if vfx_pool != null:
			vfx_pool.spawn_spark(spark_p)
		AudioManager.play_sfx("sword-draw")
		battle.emit_signal("combat_callout", "PERFECT PARRY!", Color(0.95, 0.96, 1.0))
	elif outcome == "blocked":
		player_eldar.add_camera_shake(0.14)
		if vfx_pool != null:
			vfx_pool.spawn_spark(spark_p)
		AudioManager.play_sfx("sword-draw")
		battle.emit_signal("combat_callout", "BLOCKED", Color(0.76, 0.84, 0.94))
	elif outcome == "hit" or outcome == "guard_broken":
		var dealt: float = float(res.get("damage", amount))
		player_eldar.add_camera_shake(0.30)
		if player_eldar.rig != null:
			player_eldar.rig.trigger_hit_flash()
		if vfx_pool != null:
			vfx_pool.spawn_spark(spark_p)
		Events.damage_dealt.emit(player_eldar.global_position + Vector3(0.0, 1.75, 0.0), dealt, false, false)
		if player_eldar.combat_state.hp <= 0.0:
			battle.emit_signal("combat_callout", "ELDAR UNCONSCIOUS — TACTICAL VIEW", Color(0.95, 0.52, 0.48))
			battle.call("set_hero_direct_mode", false)
	return {"handled": true, "hp": player_eldar.combat_state.hp}

static func handle_eldar_swing(battle: Node3D, blade_base: Vector3, blade_tip: Vector3, dmg: float) -> void:
	var player_eldar: EldarController = battle.get("player_eldar") as EldarController
	if not bool(battle.get("active")) or not bool(battle.get("_hero_direct_mode")) or player_eldar == null:
		return
	var soldiers: Array = battle.get("soldiers") as Array
	var vfx_pool: VfxPool = battle.get("vfx_pool") as VfxPool
	var seg: Vector3 = blade_tip - blade_base
	var seg_len2: float = maxf(0.001, seg.length_squared())
	for sv: Variant in soldiers:
		var s: RiggedSoldier = sv as RiggedSoldier
		if not is_instance_valid(s) or s.is_dead or s.unit_data == null or s.unit_data.friendly:
			continue
		var center: Vector3 = s.global_position + Vector3(0.0, 1.15, 0.0)
		var closest: Vector3 = blade_base + seg * clampf((center - blade_base).dot(seg) / seg_len2, 0.0, 1.0)
		if closest.distance_to(center) <= 1.05:
			player_eldar.combat_state.hit_registered_this_swing = true
			s.last_attacker_name = "Eldar Garamov"
			var pre_hp: float = s.hp
			s.apply_damage(dmg * 1.35, WeaponData.DamageType.ARMOR_PIERCING, vfx_pool, true, player_eldar.global_position)
			battle.set("_player_damage_dealt", float(battle.get("_player_damage_dealt")) + maxf(0.0, pre_hp - s.hp))
			if s.is_dead:
				battle.set("_player_kills", int(battle.get("_player_kills")) + 1)
			battle.set("_hitstop_timer", 0.035)
			player_eldar.add_camera_shake(0.24)
			AudioManager.play_sfx("sword-draw")
			break

static func handle_eldar_bash(battle: Node3D, origin: Vector3, fwd: Vector3) -> void:
	if not bool(battle.get("active")) or not bool(battle.get("_hero_direct_mode")):
		return
	var soldiers: Array = battle.get("soldiers") as Array
	var vfx_pool: VfxPool = battle.get("vfx_pool") as VfxPool
	for sv: Variant in soldiers:
		var s: RiggedSoldier = sv as RiggedSoldier
		if not is_instance_valid(s) or s.is_dead or s.unit_data == null or s.unit_data.friendly:
			continue
		var diff: Vector3 = (s.global_position + Vector3(0.0, 1.0, 0.0)) - origin
		if diff.length() <= 2.3 and diff.normalized().dot(fwd) > 0.30:
			s.last_attacker_name = "Eldar Garamov"
			s.apply_damage(12.0, WeaponData.DamageType.IMPACT, vfx_pool, true, origin)
			battle.set("_hitstop_timer", 0.035)
			battle.emit_signal("combat_callout", "GUARD BROKEN!", UITokens.BRASS_BRIGHT)
			break

static func step_active_bolts(battle: Node3D, delta: float) -> void:
	var active_bolts: Array = battle.get("_active_bolts") as Array
	var soldiers: Array = battle.get("soldiers") as Array
	var vfx_pool: VfxPool = battle.get("vfx_pool") as VfxPool
	var mf: MoraleRoutingFSM = battle.get("morale_fsm") as MoraleRoutingFSM
	for i: int in range(active_bolts.size() - 1, -1, -1):
		var b: Dictionary = active_bolts[i] as Dictionary
		b["life"] = float(b["life"]) - delta
		var mn: Node3D = b["node"] as Node3D
		if float(b["life"]) <= 0.0 or mn == null or not is_instance_valid(mn):
			if mn != null and is_instance_valid(mn):
				mn.queue_free()
			active_bolts.remove_at(i)
			continue
		if bool(b["stuck"]):
			continue
		var cur_p: Vector3 = b["pos"] as Vector3
		var cur_v: Vector3 = b["vel"] as Vector3
		var nxt: Dictionary = RangedWeaponController.step_parabolic_bolt(cur_p, cur_v, delta)
		var next_p: Vector3 = nxt["pos"] as Vector3
		var next_v: Vector3 = nxt["vel"] as Vector3
		b["pos"] = next_p; b["vel"] = next_v; mn.position = next_p
		if next_v.length_squared() > 0.01:
			mn.basis = Basis.looking_at(next_v.normalized(), Vector3.UP) * Basis(Vector3.RIGHT, PI * 0.5)
		var best_s: RiggedSoldier = null
		var best_t: float = 2.0
		var best_hit_p: Vector3 = next_p
		var seg_xz := Vector2(next_p.x - cur_p.x, next_p.z - cur_p.z)
		var seg_len_sq: float = seg_xz.length_squared()
		for sv: Variant in soldiers:
			var s: RiggedSoldier = sv as RiggedSoldier
			if not is_instance_valid(s) or s.is_dead or s.unit_data == null or s.unit_data.friendly:
				continue
			var s_xz := Vector2(s.global_position.x - cur_p.x, s.global_position.z - cur_p.z)
			var t_seg: float = clampf(s_xz.dot(seg_xz) / maxf(0.0001, seg_len_sq), 0.0, 1.0)
			var hit_pt: Vector3 = cur_p.lerp(next_p, t_seg)
			var dxz: float = Vector2(hit_pt.x - s.global_position.x, hit_pt.z - s.global_position.z).length()
			var dy: float = hit_pt.y - s.global_position.y
			if dxz <= 0.28 and dy >= 0.05 and dy <= 1.95 and t_seg < best_t:
				best_t = t_seg; best_s = s; best_hit_p = hit_pt
		if best_s != null:
			var res: Dictionary = RangedWeaponController.evaluate_bolt_hit(best_hit_p.y, best_s.global_position.y, next_v.length(), float(b["dmg"]))
			var hit_dmg: float = float(res["damage"])
			var is_hs: bool = bool(res["headshot"])
			best_s.last_attacker_name = "Eldar Arbalest"
			var pre: float = best_s.hp
			best_s.apply_damage(hit_dmg, WeaponData.DamageType.ARMOR_PIERCING, vfx_pool, is_hs, cur_p)
			battle.set("_player_damage_dealt", float(battle.get("_player_damage_dealt")) + maxf(0.0, pre - best_s.hp))
			if best_s.is_dead:
				battle.set("_player_kills", int(battle.get("_player_kills")) + 1)
				if mf != null:
					mf.apply_casualty(false, false, false, false)
			if is_hs:
				AudioManager.play_sfx("sword-draw")
				battle.emit_signal("combat_callout", "HEADSHOT! 1.8x (%d)" % int(hit_dmg), Color(1.0, 0.88, 0.42))
			mn.queue_free(); active_bolts.remove_at(i)
			continue
		if next_p.y <= float(battle.call("sample_walkable_height", next_p.x, next_p.z)) + 0.03:
			b["stuck"] = true
			b["life"] = minf(float(b["life"]), 1.8)

static func finalize_battle(battle: Node3D, alive_e: int) -> void:
	Engine.time_scale = 1.0
	battle.set("_slow_mo", false)
	battle.set("active", false)
	var victory: bool = (alive_e == 0)
	var f_dep: int = 0; var e_dep: int = 0; var f_kill: int = 0; var f_wnd: int = 0; var e_kill: int = 0
	var soldiers: Array = battle.get("soldiers") as Array
	var eldar_soldier: RiggedSoldier = battle.get("eldar_soldier") as RiggedSoldier
	for sv: Variant in soldiers:
		var s: RiggedSoldier = sv as RiggedSoldier
		if not is_instance_valid(s) or s.unit_data == null:
			continue
		if s.unit_data.friendly:
			f_dep += 1
			if s.is_dead: f_kill += 1
			elif s.hp < s.max_hp * 0.72: f_wnd += 1
		else:
			e_dep += 1
			if s.is_dead: e_kill += 1
	battle.set("last_battle_deployed_f", f_dep)
	battle.set("last_battle_killed_f", f_kill)
	battle.set("last_battle_remaining_f", f_dep - f_kill)
	battle.set("last_battle_wounded_f", f_wnd)
	battle.set("last_battle_deployed_e", e_dep)
	var mvp_name: String = "Black Banner Vanguard"
	var p_dmg: float = float(battle.get("_player_damage_dealt"))
	var p_kills: int = int(battle.get("_player_kills"))
	var best_sc: float = 0.0
	if p_dmg > 0.0 or p_kills > 0:
		mvp_name = "Grand Duke Eldar Garamov (%d kills)" % p_kills if p_kills > 0 else "Grand Duke Eldar Garamov"
		best_sc = p_dmg + float(p_kills) * 60.0
	var hero_mode: bool = bool(battle.get("_hero_direct_mode"))
	for sm_v: Variant in soldiers:
		var sm: RiggedSoldier = sm_v as RiggedSoldier
		if not is_instance_valid(sm) or sm.unit_data == null or not sm.unit_data.friendly:
			continue
		if sm == eldar_soldier and hero_mode:
			continue
		var sc_m: float = sm.damage_dealt_total + float(sm.kills_total) * 60.0
		if sc_m > best_sc:
			best_sc = sc_m
			mvp_name = "%s (%d kills)" % [sm.unit_data.display_name, sm.kills_total] if sm.kills_total > 0 else sm.unit_data.display_name
	AudioManager.play_mood("campaign")
	battle.emit_signal("battle_finished", victory, str(battle.get("enemy_label")), f_kill, e_kill, mvp_name)
