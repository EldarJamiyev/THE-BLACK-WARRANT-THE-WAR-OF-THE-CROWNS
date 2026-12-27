class_name RiggedSoldier
extends CharacterBody3D
## RiggedSoldier — Real Skeletal Medieval Combatant with BoneAttachment3D Weapon Sockets,
## Organic Scale/Anim Variance, Directional Flank Bonus (+35%), Shieldwall Mitigation, Morale & AttackTokenManager.

const MIN_SEPARATION_DIST: float = 0.92
const MELEE_DPS_SCALE: float = 0.18
const BRIDGE_HALF_WIDTH: float = 2.95
const RIVER_HALF_Z: float = 8.4

@export var unit_data: UnitData = null

var rig: WeaponSocketRig = null
var nav_agent: NavigationAgent3D = null
var hp: float = 100.0
var max_hp: float = 100.0
var morale: float = 100.0
var is_dead: bool = false
var unit_index: int = 0
var group_id: int = 1 # 1=Infantry, 2=Ranged, 3=Cavalry, 4=House Guard
var formation_mode: String = "shieldwall"
var formation_anchor: Vector3 = Vector3.INF
var is_open_field: bool = false
var active_order: String = "shieldwall"
var last_attacker_name: String = ""
var damage_dealt_total: float = 0.0
var kills_total: int = 0
var damage_interceptor: Callable = Callable()
var _stuck_timer: float = 0.0
var _last_check_pos: Vector3 = Vector3.ZERO

func force_repath() -> void:
	_nav_repath_timer = 0.0
	_stuck_timer = 0.0
var _attack_cd: float = 0.0
var _flank_sign: float = 1.0
var _target_unit: RiggedSoldier = null
var _death_collapse_t: float = 0.0
var _bleed_timer: float = 0.0
var _stagger_timer: float = 0.0
var _ground_y_provider: Callable = Callable()
var _nav_repath_timer: float = 0.0
var _death_start_basis: Basis = Basis.IDENTITY
var _death_target_basis: Basis = Basis.IDENTITY
var _death_target_y: float = 0.0
var _death_initialized: bool = false

func configure(data: UnitData, idx: int, ground_y_cb: Callable = Callable()) -> void:
	unit_data = data
	unit_index = idx
	max_hp = data.max_hp
	hp = max_hp
	morale = 100.0
	_flank_sign = 1.0 if (idx % 2 == 0) else -1.0
	_ground_y_provider = ground_y_cb

	# Named physics layer assignment: Ally=3, Enemy=4, World=1
	collision_layer = (1 << 2) if data.friendly else (1 << 3)
	collision_mask = 1
	floor_snap_length = 0.45
	floor_max_angle = deg_to_rad(50.0)

	var col := CollisionShape3D.new()
	var cap := CapsuleShape3D.new()
	cap.radius = 0.36
	cap.height = 1.85
	col.shape = cap
	col.position = Vector3(0.0, 0.925, 0.0)
	add_child(col)

	nav_agent = NavigationAgent3D.new()
	nav_agent.name = "NavAgent"
	nav_agent.path_desired_distance = 0.75
	nav_agent.target_desired_distance = 1.55
	nav_agent.radius = 0.32
	nav_agent.height = 1.85
	add_child(nav_agent)

	rig = WeaponSocketRig.new()
	rig.name = "WeaponSocketRig"
	# Organic soldier height & shoulder variance (0.96..1.04) so formations look genuinely human (Fix #11)
	if data.unit_id != "eldar_garamov":
		var rng := RandomNumberGenerator.new()
		rng.seed = 77103 + idx * 919
		rig.scale = Vector3(rng.randf_range(0.95, 1.05), rng.randf_range(0.96, 1.04), rng.randf_range(0.96, 1.04))
	add_child(rig)
	rig.setup_character(data.character_glb)
	rig.setup_locomotion_blend_tree()

	if not data.primary_weapon_id.is_empty():
		rig.equip_weapon(WeaponData.make_preset(data.primary_weapon_id))
	if not data.offhand_weapon_id.is_empty():
		rig.equip_weapon(WeaponData.make_preset(data.offhand_weapon_id))
	# Eliminate A/T-pose stiffness in formation: crossbow aim, shieldwall brace, or sovereign guard stance!
	if data.unit_id == "eldar_garamov":
		rig.set_stance_mode(&"sovereign_ready")
	elif data.primary_weapon_id == "wpn_heavy_crossbow":
		rig.set_stance_mode(&"crossbow_aim")
	elif not data.offhand_weapon_id.is_empty():
		rig.set_stance_mode(&"shieldwall_brace")
	else:
		rig.set_stance_mode(&"halberd_guard")

func apply_rally_boost(hp_restore: float, morale_restore: float) -> void:
	if is_dead:
		return
	hp = minf(max_hp, hp + hp_restore)
	morale = minf(100.0, morale + morale_restore)
	_stagger_timer = 0.0

func apply_damage(amount: float, dmg_type: WeaponData.DamageType, vfx_pool: VfxPool, is_crit: bool = false, attacker_pos: Vector3 = Vector3.INF) -> void:
	if is_dead or unit_data == null:
		return
	if damage_interceptor.is_valid():
		var res: Dictionary = damage_interceptor.call(amount, attacker_pos) as Dictionary
		if bool(res.get("handled", false)):
			hp = float(res.get("hp", hp))
			if hp <= 0.0:
				is_dead = true
				_death_collapse_t = 0.01
				_death_initialized = false
				Events.unit_killed.emit(unit_data.display_name, unit_data.friendly, global_position)
			return
	var mult: float = UnitData.compute_damage_multiplier(dmg_type, unit_data.armor_class)
	var flanked: bool = false
	if attacker_pos != Vector3.INF:
		var incoming: Vector3 = global_position - attacker_pos
		incoming.y = 0.0
		if incoming.length_squared() > 0.01:
			var my_fwd: Vector3 = global_transform.basis.z.normalized()
			var dot_f: float = my_fwd.dot(incoming.normalized())
			if dot_f > 0.35:
				mult *= 1.35
				flanked = true
				is_crit = true
			elif unit_data.friendly and active_order == "shieldwall" and dot_f < -0.25 and dmg_type == WeaponData.DamageType.PHYSICAL:
				mult *= 0.65

	var final_dmg: float = maxf(1.0, amount * mult)
	hp = maxf(0.0, hp - final_dmg)
	morale = maxf(0.0, morale - (16.0 if flanked else 7.5))
	if is_crit:
		_stagger_timer = 0.24
	if dmg_type == WeaponData.DamageType.IMPACT:
		_bleed_timer = 3.0
	if rig != null:
		rig.trigger_hit_flash()
		rig.play_anim(WeaponSocketRig.ANIM_FLINCH, true)
	if vfx_pool != null:
		vfx_pool.spawn_spark(global_position + Vector3(0.0, 1.25, 0.0))
	Events.damage_dealt.emit(global_position + Vector3(0.0, 1.8, 0.0), final_dmg, is_crit, not unit_data.friendly)

	if hp <= 0.0:
		is_dead = true
		_death_collapse_t = 0.01
		_death_initialized = false
		var kill_label: String = unit_data.display_name
		if not last_attacker_name.is_empty():
			kill_label = "%s -> %s" % [last_attacker_name, unit_data.display_name]
		Events.unit_killed.emit(kill_label, unit_data.friendly, global_position)

func _init_surface_aligned_death() -> void:
	_death_initialized = true
	if rig != null:
		rig.drop_weapons_on_death(get_parent() as Node3D)
		rig.flatten_corpse_limbs()
	_death_start_basis = basis.orthonormalized()
	# Dual raycast (feet + forward fall point) so fallen soldiers align flush to sloped bridge steps & NEVER hover mid-air!
	var fall_dir: Vector3 = -global_transform.basis.z
	fall_dir.y = 0.0
	fall_dir = fall_dir.normalized() if fall_dir.length_squared() > 0.01 else Vector3.BACK
	var hit_n: Vector3 = Vector3.UP
	var y_feet: float = global_position.y
	var y_head: float = global_position.y
	if is_inside_tree():
		var space: PhysicsDirectSpaceState3D = get_world_3d().direct_space_state
		var q1 := PhysicsRayQueryParameters3D.create(global_position + Vector3(0, 3.0, 0), global_position + Vector3(0, -4.0, 0), 1)
		q1.exclude = [get_rid()]
		var h1: Dictionary = space.intersect_ray(q1)
		if not h1.is_empty():
			y_feet = (h1.get("position", global_position) as Vector3).y
			hit_n = (h1.get("normal", Vector3.UP) as Vector3).normalized()
		var head_xz: Vector3 = global_position + fall_dir * 1.15
		var q2 := PhysicsRayQueryParameters3D.create(head_xz + Vector3(0, 3.0, 0), head_xz + Vector3(0, -4.0, 0), 1)
		q2.exclude = [get_rid()]
		var h2: Dictionary = space.intersect_ray(q2)
		if not h2.is_empty():
			y_head = (h2.get("position", head_xz) as Vector3).y
	var slope_vec: Vector3 = Vector3(fall_dir.x * 1.15, y_head - y_feet, fall_dir.z * 1.15).normalized()
	var right_v: Vector3 = slope_vec.cross(hit_n).normalized()
	if right_v.length_squared() < 0.01:
		right_v = Vector3.RIGHT
	var surf_up: Vector3 = right_v.cross(slope_vec).normalized()
	# Ensure strictly right-handed (det == +1.0) orthonormal Basis so Quaternion slerp NEVER logs a warning!
	_death_target_basis = Basis(-right_v, slope_vec, -surf_up).orthonormalized()
	_death_target_y = minf(y_feet, (y_feet + y_head) * 0.5) + 0.11

func get_corpse_float_error() -> float:
	if not is_dead or not is_inside_tree():
		return 0.0
	var space: PhysicsDirectSpaceState3D = get_world_3d().direct_space_state
	var q := PhysicsRayQueryParameters3D.create(global_position + Vector3(0, 3.0, 0), global_position + Vector3(0, -4.0, 0), 1)
	q.exclude = [get_rid()]
	var h: Dictionary = space.intersect_ray(q)
	if h.is_empty():
		return 0.0
	var surf_y: float = (h.get("position", global_position) as Vector3).y
	return maxf(0.0, global_position.y - (surf_y + 0.15))

func snap_to_walkable_surface() -> void:
	if not is_inside_tree():
		return
	var space: PhysicsDirectSpaceState3D = get_world_3d().direct_space_state
	var ray_from := Vector3(global_position.x, global_position.y + 5.5, global_position.z)
	var ray_to := Vector3(global_position.x, global_position.y - 6.0, global_position.z)
	var query := PhysicsRayQueryParameters3D.create(ray_from, ray_to, 1) # Layer 1: Walkable World/Bridge Deck
	query.exclude = [get_rid()]
	var hit: Dictionary = space.intersect_ray(query)
	if not hit.is_empty():
		var hit_pos: Vector3 = hit.get("position", global_position) as Vector3
		global_position.y = hit_pos.y
		return
	if _ground_y_provider.is_valid():
		global_position.y = float(_ground_y_provider.call(global_position.x, global_position.z))

func _compute_separation(all_units: Array[RiggedSoldier]) -> Vector3:
	var sep := Vector3.ZERO
	for other: RiggedSoldier in all_units:
		if other == self or not is_instance_valid(other) or other.is_dead:
			continue
		var diff: Vector3 = global_position - other.global_position
		diff.y = 0.0
		var d2: float = diff.length_squared()
		if d2 > 0.0001 and d2 < MIN_SEPARATION_DIST * MIN_SEPARATION_DIST:
			var d: float = sqrt(d2)
			var push: float = (MIN_SEPARATION_DIST - d) / MIN_SEPARATION_DIST
			sep += (diff / d) * (push * 2.2)
	return sep

func _resolve_waypoint(target_pos: Vector3) -> Vector3:
	if is_open_field:
		return target_pos
	# Clean widened bridge stair funnel: strictly forward centerline through south/north stairs (zero stair-lip deadlock!)
	var my_z: float = global_position.z
	var tgt_z: float = target_pos.z
	var lane_x: float = clampf(float((unit_index % 4) - 1.5) * 0.72, -1.55, 1.55)
	if my_z > 5.5 and tgt_z < 4.5:
		if absf(global_position.x) > 1.95 and my_z > 8.2:
			return Vector3(lane_x, global_position.y, 8.8)
		return Vector3(lane_x, global_position.y, -1.2)
	if my_z < -5.5 and tgt_z > -4.5:
		if absf(global_position.x) > 1.95 and my_z < -8.2:
			return Vector3(lane_x, global_position.y, -8.8)
		return Vector3(lane_x, global_position.y, 1.2)
	if absf(my_z) <= 8.2 and ((my_z > 0.0 and tgt_z < -1.5) or (my_z < 0.0 and tgt_z > 1.5)):
		return Vector3(lane_x, global_position.y, clampf(tgt_z, -7.0, 7.0))
	if nav_agent != null and nav_agent.is_inside_tree():
		if _nav_repath_timer <= 0.0:
			nav_agent.target_position = target_pos
			_nav_repath_timer = 0.25
		if not nav_agent.is_navigation_finished():
			var next_pt: Vector3 = nav_agent.get_next_path_position()
			if next_pt.distance_squared_to(global_position) > 0.04:
				return next_pt
	return target_pos

func step_ai(delta: float, all_units: Array[RiggedSoldier], order: String, tokens: AttackTokenManager, vfx_pool: VfxPool) -> void:
	if unit_data == null:
		return
	active_order = order
	if is_dead:
		if not _death_initialized:
			_init_surface_aligned_death()
		if rig != null and rig.has_mixamo_library():
			# Real Mixamo death_flat animation collapses the soldier cleanly onto the floor in-place!
			return
		if _death_collapse_t < 1.0:
			_death_collapse_t = minf(1.0, _death_collapse_t + delta * 2.6)
			var ease_t: float = 1.0 - pow(1.0 - _death_collapse_t, 2.0)
			var q0: Quaternion = _death_start_basis.get_rotation_quaternion()
			var q1: Quaternion = _death_target_basis.get_rotation_quaternion()
			basis = Basis(q0.slerp(q1, ease_t))
			global_position.y = lerpf(global_position.y, _death_target_y, ease_t)
		return

	if _bleed_timer > 0.0:
		_bleed_timer = maxf(0.0, _bleed_timer - delta)
		hp = maxf(1.0, hp - 1.2 * delta)
	if _stagger_timer > 0.0:
		_stagger_timer = maxf(0.0, _stagger_timer - delta)
		return

	_attack_cd = maxf(0.0, _attack_cd - delta)
	_nav_repath_timer = maxf(0.0, _nav_repath_timer - delta)

	if _target_unit == null or not is_instance_valid(_target_unit) or _target_unit.is_dead or (Engine.get_physics_frames() % 6 == unit_index % 6):
		_target_unit = _find_nearest_enemy(all_units)

	if _target_unit == null:
		if rig != null:
			rig.play_anim(WeaponSocketRig.ANIM_IDLE)
		return

	var to_enemy: Vector3 = _target_unit.global_position - global_position
	to_enemy.y = 0.0
	var dist: float = to_enemy.length()
	var dir_enemy: Vector3 = to_enemy.normalized() if dist > 0.001 else Vector3.FORWARD

	var is_ranged: bool = (unit_data.primary_weapon_id == "wpn_heavy_crossbow")
	# On F3 Charge, ALL units (including crossbowmen) climb onto the bridge arch crest to fight/fire point-blank (zero frozen rear cluster!)
	var engage_dist: float = (2.65 if order == "charge" else 16.5) if is_ranged else 2.25
	var sep: Vector3 = _compute_separation(all_units)

	if dist > engage_dist or (not is_open_field and unit_data.friendly and order == "charge" and global_position.z > 4.2):
		var move_mult: float = 1.0
		var desired_target: Vector3 = _target_unit.global_position
		if unit_data.friendly:
			if formation_anchor != Vector3.INF and order != "charge" and global_position.distance_to(formation_anchor) > 0.85 and dist > 4.2:
				desired_target = formation_anchor
				move_mult = 1.15
			elif order == "hold":
				move_mult = 0.25
			elif order == "charge":
				move_mult = 1.52
				# Explicit bridge-crest intermediate waypoint (x=lane_x, z=0.0) so 100% of south-bank units climb cleanly onto the arch!
				if not is_open_field and global_position.z > 3.5:
					var lane_cx: float = clampf(float((unit_index % 4) - 1.5) * 0.68, -1.5, 1.5)
					desired_target = Vector3(lane_cx, global_position.y, 0.0)
			elif order == "shieldwall" and not is_ranged and not is_open_field:
				# Disciplined 2-rank Shieldwall HOLDS firmly at the south bridgehead crest (z = 5.4..6.6) until hostiles enter melee range!
				var local_i: int = maxi(0, unit_index)
				var slot_col: int = local_i % 4
				var slot_row: int = mini(1, int(local_i / 4))
				var slot_x: float = lerpf(-1.60, 1.60, float(slot_col) / 3.0)
				var slot_z: float = 5.4 + float(slot_row) * 1.25
				var slot_pos := Vector3(slot_x, global_position.y, slot_z)
				if global_position.distance_to(slot_pos) > 0.75 and dist > 3.4:
					desired_target = slot_pos
					move_mult = 1.05
				elif dist > 3.4 and _target_unit.global_position.z < 2.2:
					# Hold tight defensive shieldwall on south crest (does NOT rush up the arch!)
					var face_b: Basis = Basis.looking_at(dir_enemy, Vector3.UP).orthonormalized()
					var cur_q: Quaternion = basis.orthonormalized().get_rotation_quaternion()
					basis = Basis(cur_q.slerp(face_b.get_rotation_quaternion(), 1.0 - exp(-10.0 * delta))).orthonormalized()
					if rig != null:
						rig.play_anim(WeaponSocketRig.ANIM_BLOCK)
					return
				else:
					move_mult = 0.95
		# Responsive stuck-unit watchdog (0.55s): eliminates north/south rear units freezing on bridge stairs!
		_stuck_timer += delta
		var stuck_nudge: Vector3 = Vector3.ZERO
		if _stuck_timer >= 0.55:
			if global_position.distance_to(_last_check_pos) < 0.20:
				_nav_repath_timer = 0.0
				stuck_nudge = Vector3(-signf(global_position.x) * 1.05, 0.0, -signf(global_position.z) * 0.95)
			_last_check_pos = global_position
			_stuck_timer = 0.0
		var wp: Vector3 = _resolve_waypoint(desired_target)
		var to_wp: Vector3 = wp - global_position
		to_wp.y = 0.0
		var dir: Vector3 = to_wp.normalized() if to_wp.length_squared() > 0.01 else dir_enemy
		var on_bridge_or_stairs: bool = absf(global_position.z) <= RIVER_HALF_Z + 4.4
		if nav_agent != null:
			nav_agent.avoidance_enabled = not on_bridge_or_stairs
		var flank: Vector3 = Vector3.ZERO if on_bridge_or_stairs else (Vector3(-dir.z, 0.0, dir.x) * (_flank_sign * 0.16 if dist > 5.0 else 0.0))
		# Inside bridge stair corridor, NEVER allow separation to push rear soldiers backward down the stairs!
		var sep_eff: Vector3 = Vector3(sep.x * 0.22, 0.0, 0.0) if on_bridge_or_stairs else (sep * 0.60)
		var steer: Vector3 = (dir + flank + sep_eff + stuck_nudge)
		steer.y = 0.0
		var move_dir: Vector3 = steer.normalized() if steer.length_squared() > 0.001 else dir

		# Smooth orthonormal quaternion facing along movement direction
		var target_basis: Basis = Basis.looking_at(move_dir, Vector3.UP).orthonormalized()
		var move_q: Quaternion = basis.orthonormalized().get_rotation_quaternion()
		basis = Basis(move_q.slerp(target_basis.get_rotation_quaternion(), 1.0 - exp(-9.0 * delta))).orthonormalized()

		# Smooth arch-climbing locomotion constrained strictly to walkable bank & bridge corridor (zero river entry!)
		var step_xz: Vector3 = Vector3(move_dir.x, 0.0, move_dir.z) * (unit_data.move_speed * move_mult * delta)
		var next_pos: Vector3 = global_position + step_xz
		if not is_open_field and absf(next_pos.z) < RIVER_HALF_Z:
			next_pos.x = clampf(next_pos.x, -BRIDGE_HALF_WIDTH + 0.18, BRIDGE_HALF_WIDTH - 0.18)
		else:
			next_pos.x = clampf(next_pos.x, -44.0, 44.0)
			next_pos.z = clampf(next_pos.z, -40.0, 40.0)
		global_position.x = next_pos.x
		global_position.z = next_pos.z
		snap_to_walkable_surface()

		if rig != null:
			if is_ranged:
				rig.stance_mode = &"crossbow_aim"
				rig.play_anim(WeaponSocketRig.ANIM_WALK)
			elif order == "shieldwall" and unit_data.friendly:
				rig.play_anim(WeaponSocketRig.ANIM_BLOCK)
			elif move_mult > 1.1:
				rig.play_anim(WeaponSocketRig.ANIM_RUN)
			else:
				rig.play_anim(WeaponSocketRig.ANIM_WALK)
	else:
		# Maintain clean personal spacing during melee clashes (zero 3m overlapping ball)
		if sep.length_squared() > 0.01:
			global_position.x += sep.x * 1.35 * delta
			global_position.z += sep.z * 1.35 * delta
			if not is_open_field and absf(global_position.z) < RIVER_HALF_Z:
				global_position.x = clampf(global_position.x, -BRIDGE_HALF_WIDTH + 0.18, BRIDGE_HALF_WIDTH - 0.18)
			snap_to_walkable_surface()

		var face_basis: Basis = Basis.looking_at(dir_enemy, Vector3.UP).orthonormalized()
		var combat_q: Quaternion = basis.orthonormalized().get_rotation_quaternion()
		basis = Basis(combat_q.slerp(face_basis.get_rotation_quaternion(), 1.0 - exp(-10.0 * delta))).orthonormalized()

		if _attack_cd <= 0.0:
			var got_token: bool = is_ranged or tokens.request_token(get_instance_id(), _target_unit.get_instance_id())
			if got_token:
				var w: WeaponData = rig.equipped_right if rig != null else null
				var base_dmg: float = (w.base_damage if w != null else 22.0) * MELEE_DPS_SCALE
				var dmg_type: WeaponData.DamageType = w.damage_type if w != null else WeaponData.DamageType.PHYSICAL
				_attack_cd = (w.attack_cooldown if w != null else 1.0) * (1.15 if unit_data.friendly else 1.16)
				if rig != null:
					if is_ranged:
						rig.stance_mode = &"crossbow_aim"
						rig.apply_spring_recoil(Vector3(0.0, 0.0, -0.07))
					else:
						rig.play_anim(WeaponSocketRig.ANIM_ATTACK, true)
						rig.apply_spring_recoil(Vector3(0.0, 0.0, 0.08))
				if is_ranged and vfx_pool != null:
					var target_ref: RiggedSoldier = _target_unit
					var origin_p: Vector3 = global_position
					var attacker_lbl: String = unit_data.display_name
					vfx_pool.spawn_bolt(
						global_position + Vector3(0.0, 1.45, 0.0),
						target_ref.global_position + Vector3(0.0, 1.15, 0.0),
						func() -> void:
							if is_instance_valid(target_ref):
								target_ref.last_attacker_name = attacker_lbl
								target_ref.apply_damage(base_dmg * 1.15, dmg_type, vfx_pool, false, origin_p)
					)
				else:
					var bonus: float = 1.20 if (unit_data.friendly and order == "charge") else 1.0
					if morale < 35.0:
						bonus *= 0.80
					_target_unit.last_attacker_name = unit_data.display_name
					var pre_hp: float = _target_unit.hp
					_target_unit.apply_damage(base_dmg * bonus, dmg_type, vfx_pool, unit_data.unit_id == "eldar_garamov", global_position)
					damage_dealt_total += maxf(0.0, pre_hp - _target_unit.hp)
					if _target_unit.is_dead:
						kills_total += 1
					tokens.release_token(get_instance_id(), _target_unit.get_instance_id())
		elif rig != null and order == "shieldwall" and unit_data.friendly:
			rig.play_anim(WeaponSocketRig.ANIM_BLOCK)

func _find_nearest_enemy(all_units: Array[RiggedSoldier]) -> RiggedSoldier:
	var best: RiggedSoldier = null
	var best_d: float = 9999.0
	for other: RiggedSoldier in all_units:
		if not is_instance_valid(other) or other.is_dead or other.unit_data == null:
			continue
		if other.unit_data.friendly == unit_data.friendly:
			continue
		var d: float = global_position.distance_squared_to(other.global_position)
		if d < best_d:
			best_d = d
			best = other
	return best
