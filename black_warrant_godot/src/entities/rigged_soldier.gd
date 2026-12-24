class_name RiggedSoldier
extends CharacterBody3D
## RiggedSoldier — Real Skeletal Medieval Combatant with BoneAttachment3D Weapon Sockets,
## FOV+Raycast Perception, Tactical Flank Detection, Morale, Status Effects & AttackTokenManager Fairness.

const FLANK_DOT_THRESHOLD: float = 0.35
const FLANK_DAMAGE_MULT: float = 1.35
const FLANK_MORALE_SHOCK: float = 16.0
const SHIELDWALL_FRONTAL_MITIGATION: float = 0.35
const WAVERING_MORALE_THRESHOLD: float = 28.0
const RALLY_RECOVER_MORALE_THRESHOLD: float = 45.0

@export var unit_data: UnitData = null

var rig: WeaponSocketRig = null
var hp: float = 100.0
var max_hp: float = 100.0
var morale: float = 100.0
var max_morale: float = 100.0
var is_wavering: bool = false
var active_effects: Array[StatusEffectData] = []
var is_dead: bool = false
var unit_index: int = 0
var _attack_cd: float = 0.0
var _flank_sign: float = 1.0
var _target_unit: RiggedSoldier = null
var _death_collapse_t: float = 0.0
var _active_order: String = ""
var _bleed_tick_timer: float = 0.0
var _bleed_dmg_accum: float = 0.0

func configure(data: UnitData, idx: int) -> void:
	unit_data = data
	unit_index = idx
	max_hp = data.max_hp
	hp = max_hp
	max_morale = 100.0
	morale = max_morale
	is_wavering = false
	active_effects.clear()
	_active_order = ""
	_bleed_tick_timer = 0.0
	_bleed_dmg_accum = 0.0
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

static func make_status_effect(
	kind: StatusEffectData.EffectKind,
	duration: float = 2.5,
	dps_val: float = 0.0,
	spd_mult: float = 1.0,
	stacks_cap: int = 3
) -> StatusEffectData:
	var eff := StatusEffectData.new()
	eff.kind = kind
	eff.duration_sec = duration
	eff.dps = dps_val
	eff.speed_mult = spd_mult
	eff.max_stacks = stacks_cap
	match kind:
		StatusEffectData.EffectKind.BLEED:
			eff.display_name = "Bleeding"
		StatusEffectData.EffectKind.STAGGER:
			eff.display_name = "Staggered"
		StatusEffectData.EffectKind.FROSTBITE:
			eff.display_name = "Frostbitten"
		StatusEffectData.EffectKind.RALLY:
			eff.display_name = "Rallied"
	return eff

func add_status_effect(effect: StatusEffectData) -> void:
	if effect == null or is_dead:
		return
	var existing_count: int = 0
	var shortest_existing: StatusEffectData = null
	for eff: StatusEffectData in active_effects:
		if eff.kind == effect.kind:
			existing_count += 1
			if shortest_existing == null or eff.duration_sec < shortest_existing.duration_sec:
				shortest_existing = eff
	if existing_count >= effect.max_stacks and shortest_existing != null:
		shortest_existing.duration_sec = maxf(shortest_existing.duration_sec, effect.duration_sec)
		return
	var inst: StatusEffectData = effect.duplicate() as StatusEffectData
	if inst != null:
		active_effects.append(inst)

func has_status_effect(kind: StatusEffectData.EffectKind) -> bool:
	for eff: StatusEffectData in active_effects:
		if eff.kind == kind and eff.duration_sec > 0.0:
			return true
	return false

func apply_rally_boost(hp_restore: float, morale_restore: float) -> void:
	if is_dead:
		return
	hp = minf(max_hp, hp + maxf(0.0, hp_restore))
	morale = minf(max_morale, morale + maxf(0.0, morale_restore))
	is_wavering = false
	for i: int in range(active_effects.size() - 1, -1, -1):
		if active_effects[i].kind == StatusEffectData.EffectKind.STAGGER:
			active_effects.remove_at(i)
	add_status_effect(make_status_effect(StatusEffectData.EffectKind.RALLY, 8.0, 0.0, 1.15, 1))

func apply_damage(
	amount: float,
	dmg_type: WeaponData.DamageType,
	vfx_pool: VfxPool,
	is_crit: bool = false,
	attacker_pos: Vector3 = Vector3.INF
) -> void:
	if is_dead or unit_data == null:
		return

	var is_flank: bool = false
	var is_frontal: bool = true
	if attacker_pos.is_finite():
		var attack_dir: Vector3 = global_position - attacker_pos
		attack_dir.y = 0.0
		if attack_dir.length_squared() > 0.0001:
			attack_dir = attack_dir.normalized()
			var target_fwd: Vector3 = -global_transform.basis.z
			target_fwd.y = 0.0
			target_fwd = target_fwd.normalized() if target_fwd.length_squared() > 0.0001 else Vector3.FORWARD
			var dot_val: float = target_fwd.dot(attack_dir)
			is_flank = dot_val > FLANK_DOT_THRESHOLD
			is_frontal = dot_val < -0.25

	var effective_crit: bool = is_crit or is_flank
	var mult: float = UnitData.compute_damage_multiplier(dmg_type, unit_data.armor_class)
	var flank_mult: float = FLANK_DAMAGE_MULT if is_flank else 1.0
	var shieldwall_mult: float = 1.0
	if unit_data.friendly and _active_order == "shieldwall" and is_frontal and dmg_type == WeaponData.DamageType.PHYSICAL:
		shieldwall_mult = 1.0 - SHIELDWALL_FRONTAL_MITIGATION

	var final_dmg: float = maxf(1.0, amount * mult * flank_mult * shieldwall_mult)
	hp = maxf(0.0, hp - final_dmg)

	var morale_loss: float = 6.0 if effective_crit else 4.0
	if is_flank:
		morale_loss += FLANK_MORALE_SHOCK
		add_status_effect(make_status_effect(StatusEffectData.EffectKind.STAGGER, 2.0, 0.0, 0.70, 1))
		add_status_effect(make_status_effect(StatusEffectData.EffectKind.BLEED, 4.0, 3.5, 0.95, 3))
	elif dmg_type == WeaponData.DamageType.IMPACT and shieldwall_mult >= 1.0:
		add_status_effect(make_status_effect(StatusEffectData.EffectKind.STAGGER, 1.5, 0.0, 0.75, 1))

	_apply_morale_delta(-morale_loss)

	if rig != null:
		rig.trigger_hit_flash()
		rig.play_anim(WeaponSocketRig.ANIM_FLINCH, true)
	if vfx_pool != null:
		vfx_pool.spawn_spark(global_position + Vector3(0.0, 1.25, 0.0))
	Events.damage_dealt.emit(global_position + Vector3(0.0, 1.8, 0.0), final_dmg, effective_crit, not unit_data.friendly)

	if hp <= 0.0:
		_trigger_death()

func _apply_morale_delta(delta_morale: float) -> void:
	if unit_data != null and unit_data.unit_id == "eldar_garamov":
		morale = max_morale
		is_wavering = false
		return
	morale = clampf(morale + delta_morale, 0.0, max_morale)
	if morale < WAVERING_MORALE_THRESHOLD:
		is_wavering = true
	elif morale >= RALLY_RECOVER_MORALE_THRESHOLD:
		is_wavering = false

func _trigger_death() -> void:
	if is_dead:
		return
	is_dead = true
	is_wavering = false
	active_effects.clear()
	_death_collapse_t = 0.01
	if unit_data != null:
		Events.unit_killed.emit(unit_data.display_name, unit_data.friendly, global_position)

func _tick_status_effects(delta: float, vfx_pool: VfxPool) -> float:
	var speed_mult: float = 1.0
	var bleed_dps: float = 0.0
	var has_rally: bool = false

	for i: int in range(active_effects.size() - 1, -1, -1):
		var eff: StatusEffectData = active_effects[i]
		if eff == null:
			active_effects.remove_at(i)
			continue
		eff.duration_sec -= delta
		if eff.kind == StatusEffectData.EffectKind.BLEED or eff.dps > 0.0:
			bleed_dps += eff.dps
		if eff.kind == StatusEffectData.EffectKind.RALLY:
			has_rally = true
		speed_mult *= eff.speed_mult
		if eff.duration_sec <= 0.0:
			active_effects.remove_at(i)

	if bleed_dps > 0.0:
		_bleed_dmg_accum += bleed_dps * delta
		_bleed_tick_timer += delta
		if _bleed_tick_timer >= 0.75 or (hp - _bleed_dmg_accum) <= 0.0:
			var tick_dmg: float = maxf(1.0, _bleed_dmg_accum)
			_bleed_dmg_accum = 0.0
			_bleed_tick_timer = 0.0
			hp = maxf(0.0, hp - tick_dmg)
			if vfx_pool != null:
				vfx_pool.spawn_spark(global_position + Vector3(0.0, 1.1, 0.0))
			if unit_data != null:
				Events.damage_dealt.emit(global_position + Vector3(0.0, 1.75, 0.0), tick_dmg, false, not unit_data.friendly)
			if hp <= 0.0:
				_trigger_death()
				return 0.0
	else:
		_bleed_tick_timer = 0.0
		_bleed_dmg_accum = 0.0

	var morale_regen: float = 3.0 if has_rally else 1.2
	_apply_morale_delta(morale_regen * delta)
	return clampf(speed_mult, 0.35, 1.40)

func step_ai(delta: float, all_units: Array[RiggedSoldier], order: String, tokens: AttackTokenManager, vfx_pool: VfxPool) -> void:
	if unit_data == null:
		return
	_active_order = order
	if is_dead:
		# Smooth grounded ragdoll fall onto bridge/field (no sudden disappear!)
		if _death_collapse_t < 1.0:
			_death_collapse_t = minf(1.0, _death_collapse_t + delta * 2.8)
			rotation_degrees.x = lerpf(0.0, -86.0, _death_collapse_t)
			position.y = lerpf(0.0, 0.22, _death_collapse_t)
		return

	var effect_speed_mult: float = _tick_status_effects(delta, vfx_pool)
	if is_dead:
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
		var move_mult: float = effect_speed_mult
		if is_wavering:
			move_mult *= 0.85
		if unit_data.friendly:
			if order == "hold":
				move_mult *= 0.15
			elif order == "charge":
				move_mult *= 1.38
			elif order == "shieldwall":
				move_mult *= 0.72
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
				var cd_mult: float = 0.82 if unit_data.friendly else 1.15
				if has_status_effect(StatusEffectData.EffectKind.RALLY):
					cd_mult *= 0.88
				elif is_wavering or has_status_effect(StatusEffectData.EffectKind.STAGGER):
					cd_mult *= 1.20
				_attack_cd = (w.attack_cooldown if w != null else 1.0) * cd_mult
				if rig != null:
					rig.play_anim(WeaponSocketRig.ANIM_ATTACK, true)
					rig.apply_spring_recoil(Vector3(0.0, 0.0, 0.08))
				if is_ranged and vfx_pool != null:
					var target_ref: RiggedSoldier = _target_unit
					var shooter_pos: Vector3 = global_position
					vfx_pool.spawn_bolt(
						global_position + Vector3(0.0, 1.45, 0.0),
						target_ref.global_position + Vector3(0.0, 1.15, 0.0),
						func() -> void:
							if is_instance_valid(target_ref):
								target_ref.apply_damage(base_dmg, dmg_type, vfx_pool, false, shooter_pos)
					)
				else:
					var bonus: float = 1.25 if (unit_data.friendly and order == "charge") else 1.0
					if has_status_effect(StatusEffectData.EffectKind.RALLY):
						bonus *= 1.10
					_target_unit.apply_damage(base_dmg * bonus, dmg_type, vfx_pool, unit_data.unit_id == "eldar_garamov", global_position)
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
