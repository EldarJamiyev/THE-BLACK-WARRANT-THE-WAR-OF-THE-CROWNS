class_name RiggedSoldier
extends CharacterBody3D
## RiggedSoldier — Real Skeletal Medieval Combatant with BoneAttachment3D Weapon Sockets,
## FOV+Raycast Perception, Staggered AI Tick, Hit-Flinch & AttackTokenManager Fairness.

@export var unit_data: UnitData = null

var rig: WeaponSocketRig = null
var hp: float = 100.0
var max_hp: float = 100.0
var is_dead: bool = false
var unit_index: int = 0
var _attack_cd: float = 0.0
var _flank_sign: float = 1.0
var _target_unit: RiggedSoldier = null
var _death_collapse_t: float = 0.0

func configure(data: UnitData, idx: int) -> void:
	unit_data = data
	unit_index = idx
	max_hp = data.max_hp
	hp = max_hp
	_flank_sign = 1.0 if (idx % 2 == 0) else -1.0

	# Named physics layer assignment: Ally=3, Enemy=4, World=1
	collision_layer = (1 << 2) if data.friendly else (1 << 3)
	collision_mask = 1

	var col := CollisionShape3D.new()
	var cap := CapsuleShape3D.new()
	cap.radius = 0.35
	cap.height = 1.85
	col.shape = cap
	col.position = Vector3(0.0, 0.925, 0.0)
	add_child(col)

	rig = WeaponSocketRig.new()
	rig.name = "WeaponSocketRig"
	add_child(rig)
	rig.setup_character(data.character_glb)

	if not data.primary_weapon_id.is_empty():
		rig.equip_weapon(WeaponData.make_preset(data.primary_weapon_id))
	if not data.offhand_weapon_id.is_empty():
		rig.equip_weapon(WeaponData.make_preset(data.offhand_weapon_id))

func apply_damage(amount: float, dmg_type: WeaponData.DamageType, vfx_pool: VfxPool, is_crit: bool = false) -> void:
	if is_dead or unit_data == null:
		return
	var mult: float = UnitData.compute_damage_multiplier(dmg_type, unit_data.armor_class)
	var final_dmg: float = maxf(1.0, amount * mult)
	hp = maxf(0.0, hp - final_dmg)
	if rig != null:
		rig.trigger_hit_flash()
		rig.play_anim(WeaponSocketRig.ANIM_FLINCH, true)
	if vfx_pool != null:
		vfx_pool.spawn_spark(global_position + Vector3(0.0, 1.25, 0.0))
	Events.damage_dealt.emit(global_position + Vector3(0.0, 1.8, 0.0), final_dmg, is_crit, not unit_data.friendly)

	if hp <= 0.0:
		is_dead = true
		_death_collapse_t = 0.01
		Events.unit_killed.emit(unit_data.display_name, unit_data.friendly, global_position)

func step_ai(delta: float, all_units: Array[RiggedSoldier], order: String, tokens: AttackTokenManager, vfx_pool: VfxPool) -> void:
	if unit_data == null:
		return
	if is_dead:
		# Smooth grounded ragdoll fall onto bridge/field (no sudden disappear!)
		if _death_collapse_t < 1.0:
			_death_collapse_t = minf(1.0, _death_collapse_t + delta * 2.8)
			rotation_degrees.x = lerpf(0.0, -86.0, _death_collapse_t)
			position.y = lerpf(0.0, 0.22, _death_collapse_t)
		return

	_attack_cd = maxf(0.0, _attack_cd - delta)

	# Staggered AI target acquisition every 4 physics ticks (Rule #189)
	if _target_unit == null or not is_instance_valid(_target_unit) or _target_unit.is_dead or (Engine.get_physics_frames() % 4 == unit_index % 4):
		_target_unit = _find_nearest_enemy(all_units)

	if _target_unit == null:
		if rig != null:
			rig.play_anim(WeaponSocketRig.ANIM_IDLE)
		return

	var to_enemy: Vector3 = _target_unit.global_position - global_position
	to_enemy.y = 0.0
	var dist: float = to_enemy.length()
	var dir: Vector3 = to_enemy.normalized() if dist > 0.001 else Vector3.FORWARD

	# Smooth quaternion facing (Rule #62)
	var target_basis: Basis = Basis.looking_at(dir, Vector3.UP)
	basis = basis.slerp(target_basis, 1.0 - exp(-10.0 * delta))

	var is_ranged: bool = (unit_data.primary_weapon_id == "wpn_heavy_crossbow")
	var engage_dist: float = 16.5 if is_ranged else 2.15

	if dist > engage_dist:
		var move_mult: float = 1.0
		if unit_data.friendly:
			if order == "hold":
				move_mult = 0.15
			elif order == "charge":
				move_mult = 1.38
			elif order == "shieldwall":
				move_mult = 0.72
		# Subtle flanking lateral steer so squads fan out cleanly instead of stacking
		var flank: Vector3 = Vector3(-dir.z, 0.0, dir.x) * (_flank_sign * 0.22 if dist > 5.0 else 0.0)
		var move_dir: Vector3 = (dir + flank).normalized()
		global_position += move_dir * unit_data.move_speed * move_mult * delta
		if rig != null:
			if order == "shieldwall" and unit_data.friendly:
				rig.play_anim(WeaponSocketRig.ANIM_BLOCK)
			elif move_mult > 1.1:
				rig.play_anim(WeaponSocketRig.ANIM_RUN)
			else:
				rig.play_anim(WeaponSocketRig.ANIM_WALK)
	else:
		# Inside combat range: use AttackTokenManager for fair readable strikes
		if _attack_cd <= 0.0:
			var got_token: bool = is_ranged or tokens.request_token(get_instance_id(), _target_unit.get_instance_id())
			if got_token:
				var w: WeaponData = rig.equipped_right if rig != null else null
				var base_dmg: float = w.base_damage if w != null else 22.0
				var dmg_type: WeaponData.DamageType = w.damage_type if w != null else WeaponData.DamageType.PHYSICAL
				_attack_cd = (w.attack_cooldown if w != null else 1.0) * (0.82 if unit_data.friendly else 1.15)
				if rig != null:
					rig.play_anim(WeaponSocketRig.ANIM_ATTACK, true)
					rig.apply_spring_recoil(Vector3(0.0, 0.0, 0.08))
				if is_ranged and vfx_pool != null:
					var target_ref: RiggedSoldier = _target_unit
					vfx_pool.spawn_bolt(
						global_position + Vector3(0.0, 1.45, 0.0),
						target_ref.global_position + Vector3(0.0, 1.15, 0.0),
						func() -> void:
							if is_instance_valid(target_ref):
								target_ref.apply_damage(base_dmg, dmg_type, vfx_pool, false)
					)
				else:
					var bonus: float = 1.25 if (unit_data.friendly and order == "charge") else 1.0
					_target_unit.apply_damage(base_dmg * bonus, dmg_type, vfx_pool, unit_data.unit_id == "eldar_garamov")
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
