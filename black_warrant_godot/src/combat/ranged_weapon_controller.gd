class_name RangedWeaponController
extends RefCounted
## RangedWeaponController — Bannerlord Manual Siege Crossbow & Warbow Ballistics.
## Features closing dynamic aim reticle, movement/mounted bloom, parabolic gravity drop,
## 1.8x Headshot multiplier, quiver counter, and reload state machine.

enum RangedPhase { READY, AIMING, RELOADING }

const GRAVITY: float = 12.8
const BOLT_SPEED: float = 42.0
const HEADSHOT_Y_OFFSET: float = 1.46
const HEADSHOT_MULTIPLIER: float = 1.8
const BASE_BOLT_DAMAGE: float = 44.0
const MIN_BLOOM_DEG: float = 0.55
const MAX_BLOOM_DEG: float = 5.80
const RELOAD_DURATION: float = 1.35

var phase: RangedPhase = RangedPhase.READY
var ammo: int = 24
var max_ammo: int = 24
var aim_bloom_deg: float = MAX_BLOOM_DEG
var reload_timer: float = 0.0
var aim_hold_time: float = 0.0

func reset(starting_ammo: int = 24) -> void:
	max_ammo = maxi(1, starting_ammo)
	ammo = max_ammo
	phase = RangedPhase.READY
	aim_bloom_deg = MAX_BLOOM_DEG
	reload_timer = 0.0
	aim_hold_time = 0.0

func begin_aim() -> bool:
	if phase != RangedPhase.READY or ammo <= 0:
		return false
	phase = RangedPhase.AIMING
	aim_hold_time = 0.0
	aim_bloom_deg = 4.2
	return true

func cancel_aim() -> void:
	if phase == RangedPhase.AIMING:
		phase = RangedPhase.READY
		aim_bloom_deg = MAX_BLOOM_DEG

func release_shot(origin: Vector3, aim_dir: Vector3) -> Dictionary:
	## Fires a physical bolt along aim_dir with current aim_bloom spread; enters RELOADING state.
	if phase != RangedPhase.AIMING or ammo <= 0:
		return {}
	ammo -= 1
	phase = RangedPhase.RELOADING if ammo > 0 else RangedPhase.READY
	reload_timer = RELOAD_DURATION if ammo > 0 else 0.0
	var dir_n: Vector3 = aim_dir.normalized()
	var spread_rad: float = deg_to_rad(aim_bloom_deg * 0.35)
	if spread_rad > 0.001:
		dir_n = (dir_n + Vector3(randf_range(-spread_rad, spread_rad), randf_range(-spread_rad, spread_rad), 0.0)).normalized()
	aim_bloom_deg = MAX_BLOOM_DEG
	return {
		"origin": origin,
		"velocity": dir_n * BOLT_SPEED,
		"damage": BASE_BOLT_DAMAGE,
		"ammo_left": ammo
	}

func step(delta: float, move_speed_mps: float, mounted: bool = false) -> void:
	if phase == RangedPhase.RELOADING:
		reload_timer = maxf(0.0, reload_timer - delta)
		if reload_timer <= 0.0:
			phase = RangedPhase.READY
	elif phase == RangedPhase.AIMING:
		aim_hold_time += delta
		var move_penalty: float = clampf(move_speed_mps * 0.28, 0.0, 2.8) + (1.1 if mounted else 0.0)
		var target_bloom: float = clampf(MIN_BLOOM_DEG + move_penalty, MIN_BLOOM_DEG, MAX_BLOOM_DEG)
		aim_bloom_deg = lerpf(aim_bloom_deg, target_bloom, 1.0 - exp(-5.5 * delta))
	else:
		aim_bloom_deg = lerpf(aim_bloom_deg, MAX_BLOOM_DEG, 1.0 - exp(-6.0 * delta))

func get_reticle_tightness() -> float:
	## Returns 0.0 (wide open) .. 1.0 (razor tight pin-point aim) for dynamic HUD reticle!
	return clampf(1.0 - ((aim_bloom_deg - MIN_BLOOM_DEG) / maxf(0.01, MAX_BLOOM_DEG - MIN_BLOOM_DEG)), 0.0, 1.0)

static func step_parabolic_bolt(pos: Vector3, vel: Vector3, delta: float) -> Dictionary:
	var next_vel: Vector3 = vel + Vector3(0.0, -GRAVITY * delta, 0.0)
	var next_pos: Vector3 = pos + next_vel * delta
	return { "pos": next_pos, "vel": next_vel }

static func evaluate_bolt_hit(hit_y: float, target_base_y: float, bolt_speed: float, base_dmg: float = BASE_BOLT_DAMAGE) -> Dictionary:
	var is_headshot: bool = (hit_y - target_base_y) >= HEADSHOT_Y_OFFSET
	var spd_scale: float = clampf(bolt_speed / BOLT_SPEED, 0.65, 1.25)
	var dmg: float = base_dmg * spd_scale * (HEADSHOT_MULTIPLIER if is_headshot else 1.0)
	return { "damage": dmg, "headshot": is_headshot }
