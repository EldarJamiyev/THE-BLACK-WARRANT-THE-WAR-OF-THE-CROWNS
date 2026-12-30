class_name ClothSpringController
extends Node
## ClothSpringController — Physical Secondary Motion for Cloaks, Surcoats & Scabbards.
## Uses native Godot 4.8 SpringBoneSimulator3D when optional cloth/scabbard bone chains exist,
## and a lightweight damped Verlet spring solver driving WeaponSocketRig's cape mesh on all
## 28-bone combat rigs. Distance-culled cleanly beyond 12.0m with zero per-frame allocations.

const MAX_SPRING_DISTANCE_M: float = 12.0
const SECONDARY_BONE_TOKENS: Array[String] = ["cape", "cloak", "surcoat", "tabard", "scabbard", "mantle"]

var _rig_root: Node3D = null
var _skeleton: Skeleton3D = null
var _cape_mesh: MeshInstance3D = null
var _spring_sim: SpringBoneSimulator3D = null
var _has_spring_sim: bool = false
var _is_culled: bool = false

# Damped Verlet secondary-motion state for non-boned capes & shader cloth uniforms
var _wind_vec: Vector3 = Vector3(0.45, 0.0, 0.15)
var _motion_vel: Vector3 = Vector3.ZERO
var _verlet_pos: Vector3 = Vector3.ZERO
var _verlet_prev: Vector3 = Vector3.ZERO
var _secondary_angle_rad: float = 0.0
var _stiffness: float = 28.0
var _damping: float = 5.2
var _gravity_pull: Vector3 = Vector3(0.0, -0.65, 0.0)


func setup(rig_root: Node3D, skeleton: Skeleton3D, cape_mesh: MeshInstance3D = null) -> void:
	_rig_root = rig_root
	_skeleton = skeleton
	_cape_mesh = cape_mesh
	_has_spring_sim = false
	_verlet_pos = Vector3.ZERO
	_verlet_prev = Vector3.ZERO
	_attach_native_spring_bones()


func set_cape_mesh(cape_mesh: MeshInstance3D) -> void:
	_cape_mesh = cape_mesh


func _attach_native_spring_bones() -> void:
	if _skeleton == null:
		return
	var chain_roots: Array[int] = []
	var bcount: int = _skeleton.get_bone_count()
	for i: int in range(bcount):
		var bname: String = _skeleton.get_bone_name(i).to_lower()
		var matched: bool = false
		for tok: String in SECONDARY_BONE_TOKENS:
			if bname.contains(tok):
				matched = true
				break
		if not matched:
			continue
		var p_idx: int = _skeleton.get_bone_parent(i)
		if p_idx >= 0:
			var pname: String = _skeleton.get_bone_name(p_idx).to_lower()
			var parent_is_cloth: bool = false
			for tok2: String in SECONDARY_BONE_TOKENS:
				if pname.contains(tok2):
					parent_is_cloth = true
					break
			if parent_is_cloth:
				continue
		chain_roots.append(i)

	if chain_roots.is_empty():
		return

	_spring_sim = SpringBoneSimulator3D.new()
	_spring_sim.name = "SecondaryClothSpringSim3D"
	_spring_sim.setting_count = chain_roots.size()
	_spring_sim.influence = 1.0
	_spring_sim.active = true
	for si: int in range(chain_roots.size()):
		var root_idx: int = chain_roots[si]
		var end_idx: int = _find_chain_leaf(root_idx)
		_spring_sim.set_root_bone(si, root_idx)
		_spring_sim.set_end_bone(si, end_idx)
		_spring_sim.set_stiffness(si, 0.35)
		_spring_sim.set_drag(si, 0.45)
		_spring_sim.set_gravity(si, 0.38)
	_skeleton.add_child(_spring_sim)
	_has_spring_sim = true


func _find_chain_leaf(bone_idx: int) -> int:
	var cur: int = bone_idx
	for _depth: int in range(8):
		var children: PackedInt32Array = _skeleton.get_bone_children(cur)
		if children.is_empty():
			break
		cur = children[0]
	return cur


func set_wind_vector(wind: Vector3) -> void:
	_wind_vec = wind
	if _spring_sim != null and is_instance_valid(_spring_sim):
		_spring_sim.external_force = _wind_vec * 0.45


func set_motion_velocity(vel: Vector3) -> void:
	_motion_vel = vel


func has_spring_bone_simulator() -> bool:
	return _has_spring_sim


func is_distance_culled() -> bool:
	return _is_culled


func get_secondary_angle_rad() -> float:
	return _secondary_angle_rad


func get_verlet_offset() -> Vector3:
	return _verlet_pos


func step_spring(delta: float, observer_pos: Vector3, is_dead: bool = false) -> void:
	if _rig_root == null or not is_instance_valid(_rig_root):
		return
	if is_dead:
		if _spring_sim != null and is_instance_valid(_spring_sim):
			_spring_sim.active = false
		return

	var dist: float = _rig_root.global_position.distance_to(observer_pos)
	if dist > MAX_SPRING_DISTANCE_M:
		_is_culled = true
		if _spring_sim != null and is_instance_valid(_spring_sim):
			_spring_sim.active = false
		return
	_is_culled = false

	if _spring_sim != null and is_instance_valid(_spring_sim):
		_spring_sim.active = true
		_spring_sim.external_force = (_wind_vec - _motion_vel * 0.35) * 0.42

	var dt: float = clampf(delta, 0.001, 0.05)
	var ext_force: Vector3 = _wind_vec * 0.55 - _motion_vel * 0.38 + _gravity_pull * 0.12
	var cur_vel: Vector3 = (_verlet_pos - _verlet_prev) / dt
	var accel: Vector3 = ext_force * 6.0 - _verlet_pos * _stiffness - cur_vel * _damping
	var next_pos: Vector3 = _verlet_pos + (_verlet_pos - _verlet_prev) * 0.88 + accel * (dt * dt)
	if next_pos.length_squared() > 0.64:
		next_pos = next_pos.normalized() * 0.80
	_verlet_prev = _verlet_pos
	_verlet_pos = next_pos
	_secondary_angle_rad = clampf(_verlet_pos.z * 0.72 + _verlet_pos.x * 0.25, -0.55, 0.55)

	if _cape_mesh != null and is_instance_valid(_cape_mesh) and _cape_mesh.material_override is ShaderMaterial:
		var csm: ShaderMaterial = _cape_mesh.material_override as ShaderMaterial
		var wind_mag: float = clampf(_wind_vec.length() * 0.055 + _motion_vel.length() * 0.015, 0.035, 0.16)
		var sway: float = clampf(_verlet_pos.length() * 1.45, 0.0, 1.0)
		csm.set_shader_parameter("wind_strength", wind_mag)
		csm.set_shader_parameter("move_sway", sway)


func _exit_tree() -> void:
	_spring_sim = null
	_cape_mesh = null
	_skeleton = null
	_rig_root = null
