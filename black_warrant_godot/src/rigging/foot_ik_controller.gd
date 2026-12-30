class_name FootIKController
extends Node
## FootIKController — Native Godot 4.8 TwoBoneIK3D Foot Grounding & Slope Clamping.
## Keeps humanoid feet grounded within <= 0.02m of uneven terrain/bridge arches using
## pre-allocated World-layer raycasts, distance-culled cleanly beyond 12.0m.

const MAX_IK_DISTANCE_M: float = 12.0
const MAX_STEP_UP_M: float = 0.45
const MAX_STEP_DOWN_M: float = 0.45
const RAY_ORIGIN_LIFT_M: float = 0.65
const RAY_DEPTH_M: float = 1.15
const FOOT_GROUND_TOLERANCE_M: float = 0.02
const WORLD_COLLISION_MASK: int = 1

var _skeleton: Skeleton3D = null
var _rig_root: Node3D = null
var _ik_modifier: TwoBoneIK3D = null
var _target_l: Marker3D = null
var _target_r: Marker3D = null
var _idx_foot_l: int = -1
var _idx_foot_r: int = -1
var _idx_pelvis: int = -1
var _ray_params: PhysicsRayQueryParameters3D = PhysicsRayQueryParameters3D.new()
var _is_setup: bool = false
var _is_culled: bool = false
var _pelvis_offset_y: float = 0.0
var _last_delta_l_m: float = 0.0
var _last_delta_r_m: float = 0.0
var _last_ground_y_l: float = 0.0
var _last_ground_y_r: float = 0.0
var _blend_l: float = 0.0
var _blend_r: float = 0.0


static func compute_foot_ground_offset(foot_y: float, ground_y: float, max_step_m: float = MAX_STEP_UP_M) -> float:
	var diff: float = ground_y - foot_y
	return clampf(diff, -max_step_m, max_step_m)


static func clamp_foot_to_ground(world_pos: Vector3, ground_y: float, sole_height_m: float = 0.0) -> Vector3:
	var target_y: float = ground_y + sole_height_m
	var offset: float = compute_foot_ground_offset(world_pos.y, target_y, MAX_STEP_UP_M)
	return Vector3(world_pos.x, world_pos.y + offset, world_pos.z)


func setup(rig_root: Node3D, skeleton: Skeleton3D) -> bool:
	_rig_root = rig_root
	_skeleton = skeleton
	_is_setup = false
	if _skeleton == null or _rig_root == null:
		return false

	var th_l: int = _skeleton.find_bone("thigh.L")
	var sh_l: int = _skeleton.find_bone("shin.L")
	var ft_l: int = _skeleton.find_bone("foot.L")
	var th_r: int = _skeleton.find_bone("thigh.R")
	var sh_r: int = _skeleton.find_bone("shin.R")
	var ft_r: int = _skeleton.find_bone("foot.R")
	if th_l < 0 or sh_l < 0 or ft_l < 0 or th_r < 0 or sh_r < 0 or ft_r < 0:
		return false

	_idx_foot_l = ft_l
	_idx_foot_r = ft_r
	_idx_pelvis = _skeleton.find_bone("pelvis")

	_ray_params.collision_mask = WORLD_COLLISION_MASK
	_ray_params.collide_with_areas = false
	_ray_params.collide_with_bodies = true

	_target_l = Marker3D.new()
	_target_l.name = "FootIKTargetL"
	_target_r = Marker3D.new()
	_target_r.name = "FootIKTargetR"
	_rig_root.add_child(_target_l)
	_rig_root.add_child(_target_r)

	_ik_modifier = TwoBoneIK3D.new()
	_ik_modifier.name = "FootGroundTwoBoneIK3D"
	_ik_modifier.setting_count = 2
	_ik_modifier.influence = 0.0
	_ik_modifier.active = false

	_ik_modifier.set_root_bone_name(0, "thigh.L")
	_ik_modifier.set_middle_bone_name(0, "shin.L")
	_ik_modifier.set_end_bone_name(0, "foot.L")

	_ik_modifier.set_root_bone_name(1, "thigh.R")
	_ik_modifier.set_middle_bone_name(1, "shin.R")
	_ik_modifier.set_end_bone_name(1, "foot.R")

	_skeleton.add_child(_ik_modifier)
	# Bind target NodePaths only after modifier enters the skeleton subtree
	_ik_modifier.set_target_node(0, _ik_modifier.get_path_to(_target_l))
	_ik_modifier.set_target_node(1, _ik_modifier.get_path_to(_target_r))

	_is_setup = true
	return true


func is_setup() -> bool:
	return _is_setup


func is_distance_culled() -> bool:
	return _is_culled


func is_ik_active() -> bool:
	return _ik_modifier != null and _ik_modifier.active


func get_pelvis_offset_y() -> float:
	return _pelvis_offset_y


func get_last_foot_delta_m(side: StringName = &"left") -> float:
	return _last_delta_l_m if side == &"left" else _last_delta_r_m


func update_grounding(delta: float, observer_pos: Vector3, is_dead: bool = false) -> void:
	if not _is_setup or _skeleton == null or not is_instance_valid(_skeleton):
		return
	if is_dead:
		_ik_modifier.active = false
		_ik_modifier.influence = 0.0
		_pelvis_offset_y = 0.0
		return

	var dist: float = _rig_root.global_position.distance_to(observer_pos)
	if dist > MAX_IK_DISTANCE_M:
		_is_culled = true
		_ik_modifier.active = false
		_ik_modifier.influence = 0.0
		return
	_is_culled = false

	var world_3d: World3D = _rig_root.get_world_3d()
	if world_3d == null or world_3d.direct_space_state == null:
		_ik_modifier.active = false
		return

	var space: PhysicsDirectSpaceState3D = world_3d.direct_space_state
	var sk_xf: Transform3D = _skeleton.global_transform
	var foot_l_w: Vector3 = sk_xf * _skeleton.get_bone_global_pose(_idx_foot_l).origin
	var foot_r_w: Vector3 = sk_xf * _skeleton.get_bone_global_pose(_idx_foot_r).origin

	var hit_l: Dictionary = _cast_foot_ray(space, foot_l_w)
	var hit_r: Dictionary = _cast_foot_ray(space, foot_r_w)
	var has_l: bool = not hit_l.is_empty()
	var has_r: bool = not hit_r.is_empty()

	if not has_l and not has_r:
		_blend_l = move_toward(_blend_l, 0.0, delta * 8.0)
		_blend_r = move_toward(_blend_r, 0.0, delta * 8.0)
		_ik_modifier.influence = maxf(_blend_l, _blend_r)
		_ik_modifier.active = _ik_modifier.influence > 0.01
		return

	var off_l: float = 0.0
	var off_r: float = 0.0
	if has_l:
		var gy_l: float = (hit_l["position"] as Vector3).y
		_last_ground_y_l = gy_l
		off_l = compute_foot_ground_offset(foot_l_w.y, gy_l, MAX_STEP_UP_M)
		var clamped_l: Vector3 = clamp_foot_to_ground(foot_l_w, gy_l, 0.0)
		_target_l.global_position = clamped_l
		_last_delta_l_m = absf(clamped_l.y - gy_l)
		_blend_l = move_toward(_blend_l, 1.0, delta * 12.0)
	else:
		_blend_l = move_toward(_blend_l, 0.0, delta * 8.0)

	if has_r:
		var gy_r: float = (hit_r["position"] as Vector3).y
		_last_ground_y_r = gy_r
		off_r = compute_foot_ground_offset(foot_r_w.y, gy_r, MAX_STEP_UP_M)
		var clamped_r: Vector3 = clamp_foot_to_ground(foot_r_w, gy_r, 0.0)
		_target_r.global_position = clamped_r
		_last_delta_r_m = absf(clamped_r.y - gy_r)
		_blend_r = move_toward(_blend_r, 1.0, delta * 12.0)
	else:
		_blend_r = move_toward(_blend_r, 0.0, delta * 8.0)

	var target_pelvis: float = minf(off_l, off_r)
	_pelvis_offset_y = lerpf(_pelvis_offset_y, clampf(target_pelvis, -MAX_STEP_DOWN_M, MAX_STEP_UP_M), clampf(delta * 10.0, 0.0, 1.0))

	var eff_inf: float = maxf(_blend_l, _blend_r)
	_ik_modifier.influence = eff_inf
	_ik_modifier.active = eff_inf > 0.01


func _cast_foot_ray(space: PhysicsDirectSpaceState3D, foot_w: Vector3) -> Dictionary:
	_ray_params.from = Vector3(foot_w.x, foot_w.y + RAY_ORIGIN_LIFT_M, foot_w.z)
	_ray_params.to = Vector3(foot_w.x, foot_w.y - RAY_DEPTH_M, foot_w.z)
	return space.intersect_ray(_ray_params)


func _exit_tree() -> void:
	_ik_modifier = null
	_target_l = null
	_target_r = null
	_skeleton = null
	_rig_root = null
