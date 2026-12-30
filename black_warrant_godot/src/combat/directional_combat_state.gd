class_name DirectionalCombatState
extends RefCounted
## DirectionalCombatState — Shared Black Warrant 4-Directional Melee, Shield Block,
## 0.22s Perfect Parry, Feint-Cancel & Shield Bash state machine used by Eldar, 1v1 Duelists & Battle3D.

enum AttackDir { LEFT = 0, RIGHT = 1, OVERHEAD = 2, THRUST = 3 }
enum CombatPhase { IDLE = 0, CHAMBER = 1, ACTIVE = 2, RECOVERY = 3, BLOCKING = 4, BASHING = 5, STAGGERED = 6 }

const PERFECT_PARRY_WINDOW: float = 0.22
const CHAMBER_PARRY_WINDOW: float = 0.18
const CHAMBER_MIN_TIME: float = 0.14
const CHAMBER_MAX_HOLD: float = 1.85
const ACTIVE_SWING_DURATION: float = 0.24
const RECOVERY_DURATION: float = 0.28
const BASH_DURATION: float = 0.28
const BASH_COOLDOWN: float = 1.10
const SWING_STAMINA_COST: float = 14.0
const BASH_STAMINA_COST: float = 18.0
const BLOCK_STAMINA_COST: float = 10.0
const STAMINA_REGEN_PER_SEC: float = 22.0
const SWEETSPOT_MIN_MULT: float = 0.85
const SWEETSPOT_PEAK_MULT: float = 1.18

var max_hp: float = 160.0
var hp: float = 160.0
var max_stamina: float = 100.0
var stamina: float = 100.0
var max_shield_hp: float = 100.0
var shield_hp: float = 100.0
var has_shield: bool = true

var phase: CombatPhase = CombatPhase.IDLE
var selected_dir: AttackDir = AttackDir.RIGHT
var active_dir: AttackDir = AttackDir.RIGHT
var block_dir: AttackDir = AttackDir.RIGHT

var phase_time: float = 0.0
var stagger_duration: float = 0.0
var bash_cd_timer: float = 0.0
var hit_registered_this_swing: bool = false
var recoil_impulse: Vector3 = Vector3.ZERO
var _release_queued: bool = false

func reset(p_max_hp: float = 160.0, p_has_shield: bool = true) -> void:
	max_hp = p_max_hp
	hp = p_max_hp
	stamina = max_stamina
	has_shield = p_has_shield
	shield_hp = max_shield_hp if p_has_shield else 0.0
	phase = CombatPhase.IDLE
	selected_dir = AttackDir.RIGHT
	active_dir = AttackDir.RIGHT
	block_dir = AttackDir.RIGHT
	phase_time = 0.0
	stagger_duration = 0.0
	bash_cd_timer = 0.0
	hit_registered_this_swing = false
	recoil_impulse = Vector3.ZERO
	_release_queued = false

static func select_direction_from_mouse(delta_xy: Vector2, current_dir: AttackDir, threshold: float = 3.5) -> AttackDir:
	if delta_xy.length() < threshold:
		return current_dir
	if absf(delta_xy.x) >= absf(delta_xy.y):
		return AttackDir.LEFT if delta_xy.x < 0.0 else AttackDir.RIGHT
	return AttackDir.OVERHEAD if delta_xy.y < 0.0 else AttackDir.THRUST

static func dir_label(d: AttackDir) -> String:
	match d:
		AttackDir.LEFT: return "LEFT"
		AttackDir.RIGHT: return "RIGHT"
		AttackDir.OVERHEAD: return "OVERHEAD"
		AttackDir.THRUST: return "THRUST"
	return "RIGHT"

func can_act() -> bool:
	return hp > 0.0 and phase != CombatPhase.STAGGERED

func begin_chamber(dir: AttackDir) -> bool:
	if not can_act():
		return false
	if phase != CombatPhase.IDLE and phase != CombatPhase.BLOCKING:
		return false
	if stamina < 8.0:
		return false
	active_dir = dir
	selected_dir = dir
	phase = CombatPhase.CHAMBER
	phase_time = 0.0
	_release_queued = false
	hit_registered_this_swing = false
	return true

func cancel_feint(into_block: bool = false) -> bool:
	if phase != CombatPhase.CHAMBER:
		return false
	_release_queued = false
	hit_registered_this_swing = false
	phase_time = 0.0
	if into_block:
		block_dir = selected_dir
		phase = CombatPhase.BLOCKING
	else:
		phase = CombatPhase.IDLE
	return true

func release_swing() -> bool:
	if phase != CombatPhase.CHAMBER:
		return false
	if phase_time < CHAMBER_MIN_TIME:
		_release_queued = true
		return true
	_enter_active_swing()
	return true

func _enter_active_swing() -> void:
	phase = CombatPhase.ACTIVE
	phase_time = 0.0
	_release_queued = false
	hit_registered_this_swing = false
	stamina = maxf(0.0, stamina - SWING_STAMINA_COST)

func begin_block(dir: AttackDir) -> bool:
	if not can_act():
		return false
	if phase == CombatPhase.CHAMBER:
		return cancel_feint(true)
	if phase == CombatPhase.ACTIVE or phase == CombatPhase.BASHING:
		return false
	block_dir = dir
	if phase != CombatPhase.BLOCKING:
		phase = CombatPhase.BLOCKING
		phase_time = 0.0
	return true

func end_block() -> void:
	if phase == CombatPhase.BLOCKING:
		phase = CombatPhase.IDLE
		phase_time = 0.0

func trigger_shield_bash() -> bool:
	if not can_act() or bash_cd_timer > 0.0:
		return false
	if phase != CombatPhase.IDLE and phase != CombatPhase.BLOCKING and phase != CombatPhase.CHAMBER:
		return false
	if stamina < BASH_STAMINA_COST:
		return false
	stamina = maxf(0.0, stamina - BASH_STAMINA_COST)
	phase = CombatPhase.BASHING
	phase_time = 0.0
	bash_cd_timer = BASH_COOLDOWN
	hit_registered_this_swing = false
	return true

func apply_stagger(duration: float) -> void:
	phase = CombatPhase.STAGGERED
	phase_time = 0.0
	stagger_duration = maxf(0.35, duration)
	_release_queued = false

func get_active_swing_progress() -> float:
	if phase != CombatPhase.ACTIVE:
		return 0.0
	return clampf(phase_time / ACTIVE_SWING_DURATION, 0.0, 1.0)

func is_in_chamber_parry_window() -> bool:
	return phase == CombatPhase.CHAMBER and phase_time <= CHAMBER_PARRY_WINDOW

func get_posture_ratio() -> float:
	return clampf(stamina / maxf(1.0, max_stamina), 0.0, 1.0)

func apply_directional_recoil(dir: AttackDir, strength: float = 1.0) -> void:
	var s: float = maxf(0.0, strength)
	match dir:
		AttackDir.LEFT: recoil_impulse = Vector3(s, 0.0, 0.35 * s)
		AttackDir.RIGHT: recoil_impulse = Vector3(-s, 0.0, 0.35 * s)
		AttackDir.OVERHEAD: recoil_impulse = Vector3(0.0, -0.4 * s, 0.85 * s)
		AttackDir.THRUST: recoil_impulse = Vector3(0.0, 0.0, s)

func trigger_kick_guard_break() -> bool:
	return trigger_shield_bash()

func step(delta: float) -> void:
	bash_cd_timer = maxf(0.0, bash_cd_timer - delta)
	recoil_impulse = recoil_impulse.lerp(Vector3.ZERO, 1.0 - exp(-10.0 * maxf(0.0, delta)))
	phase_time += delta
	match phase:
		CombatPhase.IDLE:
			stamina = minf(max_stamina, stamina + STAMINA_REGEN_PER_SEC * delta)
		CombatPhase.BLOCKING:
			stamina = minf(max_stamina, stamina + STAMINA_REGEN_PER_SEC * 0.35 * delta)
		CombatPhase.CHAMBER:
			if (_release_queued and phase_time >= CHAMBER_MIN_TIME) or phase_time >= CHAMBER_MAX_HOLD:
				_enter_active_swing()
		CombatPhase.ACTIVE:
			if phase_time >= ACTIVE_SWING_DURATION:
				phase = CombatPhase.RECOVERY
				phase_time = 0.0
		CombatPhase.RECOVERY:
			if phase_time >= RECOVERY_DURATION:
				phase = CombatPhase.IDLE
				phase_time = 0.0
		CombatPhase.BASHING:
			if phase_time >= BASH_DURATION:
				phase = CombatPhase.IDLE
				phase_time = 0.0
		CombatPhase.STAGGERED:
			if phase_time >= stagger_duration:
				phase = CombatPhase.IDLE
				phase_time = 0.0

static func compute_sweetspot_multiplier(norm_blade_pos: float) -> float:
	## Hilt glancing hits deal reduced damage; upper-third sweet-spot tip maximizes piercing/cleave momentum.
	var t: float = clampf(norm_blade_pos, 0.0, 1.0)
	if t >= 0.60 and t <= 0.92:
		return SWEETSPOT_PEAK_MULT
	return lerpf(SWEETSPOT_MIN_MULT, 1.05, t)

func compute_strike_damage(base_weapon_dmg: float, relative_speed: float, dir: AttackDir, sweetspot_mult: float = 1.0) -> float:
	# Grounded physics momentum formula: D = D_base * (0.65 + 0.085 * v_rel) * M_sweetspot
	var v_clamped: float = clampf(relative_speed, 0.0, 16.0)
	var speed_mult: float = 0.65 + 0.085 * v_clamped
	var dir_mult: float = 1.12 if dir == AttackDir.OVERHEAD else (1.06 if dir == AttackDir.THRUST else 1.0)
	var m_ss: float = clampf(sweetspot_mult, SWEETSPOT_MIN_MULT, SWEETSPOT_PEAK_MULT)
	return roundf(base_weapon_dmg * speed_mult * dir_mult * m_ss)

func evaluate_incoming_hit(attacker_dir: AttackDir, raw_dmg: float, frontal_arc: bool = true) -> Dictionary:
	if hp <= 0.0:
		return { "outcome": "dead", "damage": 0.0, "stagger_attacker": 0.0, "shield_broken": false, "momentum_reversed": false }
	# Chamber-Parry: matching opponent attack direction during early CHAMBER (<= 0.18s) reverses momentum!
	if frontal_arc and phase == CombatPhase.CHAMBER and active_dir == attacker_dir and phase_time <= CHAMBER_PARRY_WINDOW:
		stamina = minf(max_stamina, stamina + 10.0)
		apply_directional_recoil(attacker_dir, 0.45)
		return { "outcome": "chamber_parry", "damage": 0.0, "stagger_attacker": 0.90, "shield_broken": false, "momentum_reversed": true }
	var shield_active: bool = has_shield and shield_hp > 0.0
	var dir_matched: bool = (block_dir == attacker_dir) or shield_active
	if frontal_arc and phase == CombatPhase.BLOCKING and dir_matched:
		if phase_time <= PERFECT_PARRY_WINDOW:
			if shield_active:
				shield_hp = maxf(0.0, shield_hp - 4.0)
			stamina = minf(max_stamina, stamina + 12.0)
			apply_directional_recoil(attacker_dir, 0.35)
			return { "outcome": "perfect_parry", "damage": 0.0, "stagger_attacker": 0.85, "shield_broken": false, "momentum_reversed": true }
		var shield_broken: bool = false
		if shield_active:
			shield_hp = maxf(0.0, shield_hp - clampf(raw_dmg * 0.55, 10.0, 26.0))
			shield_broken = shield_hp <= 0.0
		stamina = maxf(0.0, stamina - BLOCK_STAMINA_COST)
		apply_directional_recoil(attacker_dir, 0.72)
		if shield_broken or stamina <= 0.0:
			apply_stagger(0.75)
			return { "outcome": "guard_broken", "damage": raw_dmg * 0.25, "stagger_attacker": 0.0, "shield_broken": shield_broken, "momentum_reversed": false }
		return { "outcome": "blocked", "damage": 0.0, "stagger_attacker": 0.0, "shield_broken": false, "momentum_reversed": false }

	# Clean hit landed!
	hp = maxf(0.0, hp - raw_dmg)
	apply_directional_recoil(attacker_dir, 1.0)
	if phase == CombatPhase.CHAMBER:
		apply_stagger(0.42)
	return { "outcome": "hit", "damage": raw_dmg, "stagger_attacker": 0.0, "shield_broken": false, "momentum_reversed": false }

func evaluate_incoming_bash(frontal_arc: bool = true) -> Dictionary:
	if hp <= 0.0:
		return { "outcome": "dead", "stagger_target": 0.0, "damage": 0.0 }
	if frontal_arc and phase == CombatPhase.BLOCKING:
		apply_stagger(0.95)
		stamina = maxf(0.0, stamina - 16.0)
		return { "outcome": "guard_broken", "stagger_target": 0.95, "damage": 6.0 }
	apply_stagger(0.50)
	hp = maxf(0.0, hp - 5.0)
	return { "outcome": "bashed", "stagger_target": 0.50, "damage": 5.0 }
