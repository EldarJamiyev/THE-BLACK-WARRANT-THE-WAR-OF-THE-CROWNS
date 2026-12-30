class_name WaterFordPhysics
extends RefCounted
## WaterFordPhysics — Deep-Water Barrier Collision, Shallow Ford Drag & Splash,
## and Camera-Proximity Foliage Alpha Fade Helpers for Battle3D & Mounted Warfare.

const WATER_SURFACE_Y: float = 0.0
const SHALLOW_FORD_MAX_DEPTH_M: float = 0.65
const DEEP_BARRIER_DEPTH_M: float = 0.70
const SHALLOW_FORD_DRAG_MULT: float = 0.65 # 35% speed drag in shallow fords
const FOLIAGE_FADE_RADIUS_M: float = 1.20

var water_surface_y: float = WATER_SURFACE_Y
var bridge_half_width_m: float = 4.60
var bridge_z_max_m: float = 9.60

func configure_river(surface_y: float, bridge_half_w: float, bridge_z_max: float) -> void:
	water_surface_y = surface_y
	bridge_half_width_m = bridge_half_w
	bridge_z_max_m = bridge_z_max

static func river_center_z(wx: float) -> float:
	var bend: float = sin(wx * 0.042) * 3.6 + sin(wx * 0.088) * 1.25
	var center_straight: float = smoothstep(5.0, 16.0, absf(wx))
	return bend * center_straight

func is_on_bridge_deck(wx: float, wz: float) -> bool:
	return absf(wx) <= bridge_half_width_m + 0.35 and absf(wz) <= bridge_z_max_m + 0.35

func compute_water_depth(world_pos: Vector3) -> float:
	## Positive value indicates meters submerged below water_surface_y; 0.0 on dry land or bridge deck.
	if is_on_bridge_deck(world_pos.x, world_pos.z):
		return 0.0
	return maxf(0.0, water_surface_y - world_pos.y)

func is_shallow_ford(world_pos: Vector3) -> bool:
	var depth: float = compute_water_depth(world_pos)
	return depth > 0.06 and depth <= SHALLOW_FORD_MAX_DEPTH_M

func is_deep_water_blocked(world_pos: Vector3) -> bool:
	return compute_water_depth(world_pos) > DEEP_BARRIER_DEPTH_M

func get_drag_multiplier(world_pos: Vector3) -> float:
	if is_shallow_ford(world_pos):
		return SHALLOW_FORD_DRAG_MULT
	if is_deep_water_blocked(world_pos):
		return 0.0
	return 1.0

func clamp_actor_position(cur_pos: Vector3, prev_safe_pos: Vector3) -> Dictionary:
	## Enforces hard barrier against riding or walking into deep water (> 0.70m depth).
	var depth: float = compute_water_depth(cur_pos)
	if depth > DEEP_BARRIER_DEPTH_M:
		var clamped := Vector3(prev_safe_pos.x, maxf(cur_pos.y, water_surface_y - DEEP_BARRIER_DEPTH_M + 0.05), prev_safe_pos.z)
		if compute_water_depth(clamped) > DEEP_BARRIER_DEPTH_M:
			clamped.y = water_surface_y - SHALLOW_FORD_MAX_DEPTH_M
		return { "pos": clamped, "blocked": true, "wading": true, "depth": depth }
	return { "pos": cur_pos, "blocked": false, "wading": depth > 0.06, "depth": depth }

static func clamp_altitude_above_deep_water(pos: Vector3, surface_y: float = WATER_SURFACE_Y) -> Vector3:
	var min_y: float = surface_y - DEEP_BARRIER_DEPTH_M
	if pos.y < min_y:
		return Vector3(pos.x, min_y, pos.z)
	return pos

static func compute_foliage_alpha(dist_to_camera_m: float) -> float:
	## Smoothly fades foliage/canopy materials near Camera3D (< 1.2m) so mounted/TPS views stay clear.
	if dist_to_camera_m >= FOLIAGE_FADE_RADIUS_M:
		return 1.0
	return clampf(dist_to_camera_m / FOLIAGE_FADE_RADIUS_M, 0.18, 1.0)

static func apply_foliage_proximity_fade(cam: Camera3D, foliage_nodes: Array[Node3D]) -> int:
	if cam == null or not is_instance_valid(cam):
		return 0
	var cam_p: Vector3 = cam.global_position
	var faded_cnt: int = 0
	for fn: Node3D in foliage_nodes:
		if fn == null or not is_instance_valid(fn):
			continue
		var d: float = fn.global_position.distance_to(cam_p)
		var alpha: float = compute_foliage_alpha(d)
		if fn is GeometryInstance3D:
			var gi: GeometryInstance3D = fn as GeometryInstance3D
			gi.transparency = clampf(1.0 - alpha, 0.0, 0.82)
			if alpha < 0.99:
				faded_cnt += 1
	return faded_cnt
