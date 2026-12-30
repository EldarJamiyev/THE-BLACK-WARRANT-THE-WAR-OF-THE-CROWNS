class_name RangedWeaponController
extends RefCounted
## RangedWeaponController — Grounded Siege Crossbow & Warbow Ballistics Controller.
## Integrates ArcheryBallistics quadratic drag, bow draw-tension reticle convergence, fatigue sway,
## crossbow crank-reload mobility penalty, quiver pickup/resupply, and 1.8x headshot multiplier.

enum RangedPhase { READY, AIMING, RELOADING }
enum WeaponKind { CROSSBOW = 0, WARBOW = 1 }

const GRAVITY: float = 12.8
const BOLT_SPEED: float = 42.0
const HEADSHOT_Y_OFFSET: float = 1.46
const HEADSHOT_MULTIPLIER: float = 1.8
const BASE_BOLT_DAMAGE: float = 44.0
const MIN_BLOOM_DEG: float = 0.55
const MAX_BLOOM_DEG: float = 5.80
const RELOAD_DURATION: float = 1.35

var weapon_kind: WeaponKind = WeaponKind.CROSSBOW
var phase: RangedPhase = RangedPhase.READY
var ammo: int = 24
var max_ammo: int = 24
var aim_bloom_deg: float = MAX_BLOOM_DEG
var reload_timer: float = 0.0
var aim_hold_time: float = 0.0
var fatigue_sway_deg: Vector2 = Vector2.ZERO

func reset(starting_ammo: int = 24, kind: WeaponKind = WeaponKind.CROSSBOW) -> void:
	weapon_kind = kind
	max_ammo = maxi(1, starting_ammo)
	ammo = max_ammo
	phase = RangedPhase.READY
	aim_bloom_deg = MAX_BLOOM_DEG
	reload_timer = 0.0
	aim_hold_time = 0.0
	fatigue_sway_deg = Vector2.ZERO

func set_weapon_kind(kind: WeaponKind) -> void:
	weapon_kind = kind
	if phase == RangedPhase.AIMING:
		cancel_aim()

func resupply_quiver(amount: int) -> int:
	var before: int = ammo
	ammo = clampi(ammo + maxi(0, amount), 0, max_ammo)
	return ammo - before

func begin_aim() -> bool:
	if phase != RangedPhase.READY or ammo <= 0:
		return false
	phase = RangedPhase.AIMING
	aim_hold_time = 0.0
	aim_bloom_deg = 4.2
	fatigue_sway_deg = Vector2.ZERO
	return true

func cancel_aim() -> void:
	if phase == RangedPhase.AIMING:
		phase = RangedPhase.READY
		aim_bloom_deg = MAX_BLOOM_DEG
		fatigue_sway_deg = Vector2.ZERO

func release_shot(origin: Vector3, aim_dir: Vector3) -> Dictionary:
	## Fires a physical arrow/bolt along aim_dir with current aim_bloom + fatigue sway; enters RELOADING.
	if phase != RangedPhase.AIMING or ammo <= 0:
		return {}
	var is_bow: bool = (weapon_kind == WeaponKind.WARBOW)
	var launch_spd: float = ArcheryBallistics.BOW_LAUNCH_SPEED * lerpf(0.68, 1.0, ArcheryBallistics.compute_draw_tension(aim_hold_time)) if is_bow else BOLT_SPEED
	if not is_bow:
		launch_spd = BOLT_SPEED
	ammo -= 1
	phase = RangedPhase.RELOADING if ammo > 0 else RangedPhase.READY
	reload_timer = (0.45 if is_bow else RELOAD_DURATION) if ammo > 0 else 0.0
	var dir_n: Vector3 = aim_dir.normalized()
	var spread_rad: float = deg_to_rad(aim_bloom_deg * 0.35)
	if spread_rad > 0.001:
		var sway_rad: Vector2 = fatigue_sway_deg * (PI / 180.0) * 0.25
		dir_n = (dir_n + Vector3(randf_range(-spread_rad, spread_rad) + sway_rad.x, randf_range(-spread_rad, spread_rad) + sway_rad.y, 0.0)).normalized()
	aim_bloom_deg = MAX_BLOOM_DEG
	fatigue_sway_deg = Vector2.ZERO
	return {
		"origin": origin,
		"velocity": dir_n * launch_spd,
		"damage": BASE_BOLT_DAMAGE if not is_bow else BASE_BOLT_DAMAGE * lerpf(0.70, 1.08, ArcheryBallistics.compute_draw_tension(aim_hold_time)),
		"armor_piercing": 0.35 if is_bow else 0.65,
		"ammo_left": ammo,
		"weapon_kind": int(weapon_kind)
	}

func step(delta: float, move_speed_mps: float, mounted: bool = false) -> void:
	var is_bow: bool = (weapon_kind == WeaponKind.WARBOW)
	if phase == RangedPhase.RELOADING:
		reload_timer = maxf(0.0, reload_timer - delta)
		fatigue_sway_deg = Vector2.ZERO
		if reload_timer <= 0.0:
			phase = RangedPhase.READY
	elif phase == RangedPhase.AIMING:
		aim_hold_time += delta
		var target_bloom: float = ArcheryBallistics.compute_draw_bloom_deg(aim_hold_time, move_speed_mps, mounted, is_bow, MIN_BLOOM_DEG, MAX_BLOOM_DEG)
		aim_bloom_deg = lerpf(aim_bloom_deg, target_bloom, 1.0 - exp(-5.5 * delta))
		fatigue_sway_deg = ArcheryBallistics.compute_fatigue_sway(aim_hold_time, is_bow)
	else:
		aim_bloom_deg = lerpf(aim_bloom_deg, MAX_BLOOM_DEG, 1.0 - exp(-6.0 * delta))
		fatigue_sway_deg = Vector2.ZERO

func get_move_speed_multiplier() -> float:
	if phase == RangedPhase.RELOADING and weapon_kind == WeaponKind.CROSSBOW:
		return ArcheryBallistics.CROSSBOW_RELOAD_MOVE_MULT
	if phase == RangedPhase.AIMING:
		return ArcheryBallistics.BOW_DRAW_MOVE_MULT
	return 1.0

func get_draw_fov_offset_deg() -> float:
	return ArcheryBallistics.compute_draw_fov_offset(aim_hold_time, phase == RangedPhase.AIMING)

func get_reticle_tightness() -> float:
	return clampf(1.0 - ((aim_bloom_deg - MIN_BLOOM_DEG) / maxf(0.01, MAX_BLOOM_DEG - MIN_BLOOM_DEG)), 0.0, 1.0)

static func step_parabolic_bolt(pos: Vector3, vel: Vector3, delta: float) -> Dictionary:
	return ArcheryBallistics.integrate_step(pos, vel, delta, GRAVITY, ArcheryBallistics.DEFAULT_DRAG_K)

static func evaluate_bolt_hit(hit_y: float, target_base_y: float, bolt_speed: float, base_dmg: float = BASE_BOLT_DAMAGE) -> Dictionary:
	var res: Dictionary = ArcheryBallistics.evaluate_projectile_hit(hit_y, target_base_y, bolt_speed, base_dmg, BOLT_SPEED, "unarmored", 0.45)
	return { "damage": float(res["damage"]), "headshot": bool(res["headshot"]), "zone": str(res["zone"]) }
