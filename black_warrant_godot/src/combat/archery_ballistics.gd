class_name ArcheryBallistics
extends RefCounted
## ArcheryBallistics — True Quadratic-Drag Parabolic Integration, Hit-Zone Armor Piercing,
## Bow Draw-Tension Reticle Convergence, Fatigue Sway & Crossbow Crank-Reload Penalties.

const DEFAULT_GRAVITY: float = 12.8
const DEFAULT_DRAG_K: float = 0.0042
const BOW_LAUNCH_SPEED: float = 48.0
const CROSSBOW_LAUNCH_SPEED: float = 42.0
const BOW_FULL_DRAW_SEC: float = 0.72
const BOW_FATIGUE_START_SEC: float = 2.60
const CROSSBOW_RELOAD_SEC: float = 1.65
const CROSSBOW_RELOAD_MOVE_MULT: float = 0.52
const BOW_DRAW_MOVE_MULT: float = 0.70
const DRAW_FOV_ZOOM_DEG: float = -10.0

const ZONE_HEAD_Y: float = 1.46
const ZONE_TORSO_Y: float = 0.85

const ZONE_MULT_HEAD: float = 1.80
const ZONE_MULT_TORSO: float = 1.00
const ZONE_MULT_LIMB: float = 0.72

static func integrate_step(pos: Vector3, vel: Vector3, delta: float, gravity: float = DEFAULT_GRAVITY, k_drag: float = DEFAULT_DRAG_K) -> Dictionary:
	## Semi-implicit Euler ballistic step: dv/dt = g - k_drag * v * |v|
	var dt: float = maxf(0.0, delta)
	var spd: float = vel.length()
	var drag_accel: Vector3 = -vel * (k_drag * spd)
	var grav_accel := Vector3(0.0, -gravity, 0.0)
	var next_vel: Vector3 = vel + (grav_accel + drag_accel) * dt
	var next_pos: Vector3 = pos + next_vel * dt
	return { "pos": next_pos, "vel": next_vel }

static func classify_hit_zone(hit_y: float, target_base_y: float) -> String:
	var rel_y: float = hit_y - target_base_y
	if rel_y >= ZONE_HEAD_Y:
		return "head"
	if rel_y >= ZONE_TORSO_Y:
		return "torso"
	return "limb"

static func get_zone_multiplier(zone: String) -> float:
	match zone:
		"head": return ZONE_MULT_HEAD
		"limb": return ZONE_MULT_LIMB
		_: return ZONE_MULT_TORSO

static func get_armor_mitigation(armor_class: String, armor_piercing: float) -> float:
	## Returns damage multiplier [0.35..1.0] after factoring armor class and bolt/arrow penetration.
	var ap: float = clampf(armor_piercing, 0.0, 1.0)
	var base_resist: float = 0.0
	match armor_class.to_lower():
		"plate": base_resist = 0.56
		"shieldwall": base_resist = 0.62
		"mail": base_resist = 0.32
		"leather": base_resist = 0.14
		_: base_resist = 0.0
	var effective_resist: float = base_resist * (1.0 - ap * 0.65)
	return clampf(1.0 - effective_resist, 0.35, 1.0)

static func evaluate_projectile_hit(
	hit_y: float,
	target_base_y: float,
	speed_mps: float,
	base_dmg: float,
	ref_speed: float = CROSSBOW_LAUNCH_SPEED,
	armor_class: String = "unarmored",
	armor_piercing: float = 0.45
) -> Dictionary:
	var zone: String = classify_hit_zone(hit_y, target_base_y)
	var zone_mult: float = get_zone_multiplier(zone)
	var spd_scale: float = clampf(speed_mps / maxf(1.0, ref_speed), 0.65, 1.25)
	var armor_mult: float = get_armor_mitigation(armor_class, armor_piercing)
	var final_dmg: float = base_dmg * spd_scale * zone_mult * armor_mult
	return {
		"damage": final_dmg,
		"zone": zone,
		"headshot": zone == "head",
		"armor_mult": armor_mult
	}

static func compute_draw_tension(hold_sec: float) -> float:
	return clampf(hold_sec / BOW_FULL_DRAW_SEC, 0.0, 1.0)

static func compute_fatigue_sway(hold_sec: float, is_bow: bool) -> Vector2:
	if not is_bow or hold_sec <= BOW_FATIGUE_START_SEC:
		return Vector2.ZERO
	var over: float = clampf((hold_sec - BOW_FATIGUE_START_SEC) / 2.2, 0.0, 1.0)
	var amp: float = over * 2.4
	return Vector2(sin(hold_sec * 3.7) * amp, cos(hold_sec * 2.9) * amp * 0.72)

static func compute_draw_bloom_deg(
	hold_sec: float,
	move_speed_mps: float,
	mounted: bool,
	is_bow: bool,
	min_bloom: float = 0.55,
	max_bloom: float = 5.80
) -> float:
	var tension: float = compute_draw_tension(hold_sec) if is_bow else clampf(hold_sec / 0.55, 0.0, 1.0)
	var base: float = lerpf(max_bloom, min_bloom, tension)
	var move_pen: float = clampf(move_speed_mps * 0.28, 0.0, 2.8) + (1.1 if mounted else 0.0)
	var fatigue_pen: float = 0.0
	if is_bow and hold_sec > BOW_FATIGUE_START_SEC:
		fatigue_pen = clampf((hold_sec - BOW_FATIGUE_START_SEC) * 1.15, 0.0, 2.6)
	return clampf(base + move_pen + fatigue_pen, min_bloom, max_bloom)

static func compute_draw_fov_offset(hold_sec: float, is_aiming: bool) -> float:
	if not is_aiming:
		return 0.0
	return DRAW_FOV_ZOOM_DEG * compute_draw_tension(hold_sec)

static func solve_aim_pitch_for_distance(horiz_dist_m: float, height_delta_m: float, launch_speed: float, gravity: float = DEFAULT_GRAVITY) -> float:
	## Computes low-arc ballistic elevation angle (radians) for AI archers hitting distant targets cleanly.
	var d: float = maxf(0.5, horiz_dist_m)
	var v2: float = launch_speed * launch_speed
	var v4: float = v2 * v2
	var disc: float = v4 - gravity * (gravity * d * d + 2.0 * height_delta_m * v2)
	if disc < 0.0:
		return 0.45
	return atan((v2 - sqrt(disc)) / maxf(0.001, gravity * d))

const MOUNTED_TWIST_MAX_DEG: float = 180.0
const GALLOP_DISPERSION_BASE_DEG: float = 1.6
const GALLOP_MIN_SPEED_MPS: float = 8.0

static func compute_mounted_release_velocity(aim_dir: Vector3, draw_speed: float, mount_vel: Vector3) -> Vector3:
	## True 360-degree horse archery velocity inheritance: v_arrow = v_release + v_mount.
	var dir_n: Vector3 = aim_dir.normalized() if aim_dir.length_squared() > 0.0001 else Vector3.FORWARD
	return dir_n * maxf(1.0, draw_speed) + mount_vel

static func clamp_mounted_upper_body_yaw(desired_yaw_deg: float, mount_yaw_deg: float) -> float:
	## Allows full +-180 deg mounted torso twist relative to galloping mount heading.
	var diff: float = wrapf(desired_yaw_deg - mount_yaw_deg, -180.0, 180.0)
	return mount_yaw_deg + clampf(diff, -MOUNTED_TWIST_MAX_DEG, MOUNTED_TWIST_MAX_DEG)

static func compute_mounted_dispersion_deg(mount_speed_mps: float, draw_tension: float) -> float:
	var spd_ratio: float = clampf(maxf(0.0, mount_speed_mps) / 11.0, 0.0, 1.35)
	var steady: float = lerpf(1.4, 0.72, clampf(draw_tension, 0.0, 1.0))
	return clampf(GALLOP_DISPERSION_BASE_DEG * spd_ratio * steady, 0.25, 4.8)
