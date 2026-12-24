class_name WeaponSocketRig
extends Node3D
## WeaponSocketRig — Strict Godot 4.8 BoneAttachment3D -> GripOffset -> WeaponMount Hierarchy (Rules #3, #101-#125).
## Zero _process()/LookAt weapon chasing, zero finger/wrist attachments, unit (1,1,1) mount scale, <0.05m palm-to-grip QA.

const ANIM_IDLE: StringName = &"Idle-loop"
const ANIM_WALK: StringName = &"Walk-loop"
const ANIM_RUN: StringName = &"Run-loop"
const ANIM_ATTACK: StringName = &"Attack_Slash"
const ANIM_BLOCK: StringName = &"Block_Shieldwall"
const ANIM_FLINCH: StringName = &"Hit_Flinch"
const ANIM_GRIP: StringName = &"Grip_Pose"

static var _glb_template_cache: Dictionary = {}

@export var character_glb_path: String = "res://assets/models/characters/char_eldar_garamov.glb"

var skeleton: Skeleton3D = null
var anim_player: AnimationPlayer = null
var right_socket: BoneAttachment3D = null
var right_grip_offset: Node3D = null
var right_weapon_mount: Node3D = null
var left_socket: BoneAttachment3D = null
var left_grip_offset: Node3D = null
var left_weapon_mount: Node3D = null
var back_socket: BoneAttachment3D = null
var back_weapon_mount: Node3D = null

var equipped_right: WeaponData = null
var equipped_left: WeaponData = null
var stance_mode: StringName = &"none"
var _mesh_instances: Array[MeshInstance3D] = []
var _flash_timer: float = 0.0
var _recoil_offset: Vector3 = Vector3.ZERO
var _recoil_vel: Vector3 = Vector3.ZERO
var _current_anim: StringName = &""
var _stance_phase: float = 0.0
var _rest_pose_cache: Dictionary = {}

static func clear_template_cache() -> void:
	for k: String in _glb_template_cache.keys():
		var n: Variant = _glb_template_cache[k]
		if n is Node and is_instance_valid(n):
			(n as Node).free()
	_glb_template_cache.clear()

static func load_glb_instance(res_path: String) -> Node3D:
	# Prefer Godot-imported PackedScene (zero detached template leaks, native VRAM compression!)
	if ResourceLoader.exists(res_path):
		var packed: PackedScene = ResourceLoader.load(res_path) as PackedScene
		if packed != null:
			var inst: Node = packed.instantiate()
			if inst is Node3D:
				return inst as Node3D
			if inst != null:
				inst.free()
	var abs_path: String = ProjectSettings.globalize_path(res_path)
	if not FileAccess.file_exists(abs_path):
		DebugLog.warn("WeaponSocketRig", "Missing GLB: %s" % res_path)
		return null
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	var err: Error = doc.append_from_file(abs_path, state)
	if err != OK:
		DebugLog.error("WeaponSocketRig", "GLTFDocument failed (%d): %s" % [err, res_path])
		return null
	var generated: Node = doc.generate_scene(state)
	if generated is Node3D:
		return generated as Node3D
	if generated != null:
		generated.free()
	return null

func setup_character(glb_path: String) -> bool:
	character_glb_path = glb_path
	for child: Node in get_children():
		child.queue_free()
	_mesh_instances.clear()
	skeleton = null
	anim_player = null

	var char_root: Node3D = load_glb_instance(glb_path)
	if char_root == null:
		return false
	char_root.name = "CharacterModel"
	add_child(char_root)

	_collect_rig_nodes(char_root)
	if skeleton == null:
		DebugLog.error("WeaponSocketRig", "No Skeleton3D found inside %s" % glb_path)
		return false

	skeleton.unique_name_in_owner = true
	_cache_bone_rests()
	_create_socket_hierarchy()
	play_anim(ANIM_IDLE)
	return true

func _cache_bone_rests() -> void:
	_rest_pose_cache.clear()
	if skeleton == null:
		return
	for i: int in range(skeleton.get_bone_count()):
		_rest_pose_cache[skeleton.get_bone_name(i)] = {
			"idx": i,
			"global_rest": skeleton.get_bone_global_rest(i)
		}

func apply_armor_palette(base_col: Color, metallic: float = 0.68, roughness: float = 0.36) -> void:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = base_col
	mat.metallic = metallic
	mat.roughness = roughness
	for mi: MeshInstance3D in _mesh_instances:
		if is_instance_valid(mi):
			mi.material_override = mat

func set_stance_mode(mode: StringName) -> void:
	stance_mode = mode
	if mode != &"none" and anim_player != null:
		anim_player.stop()
		_apply_natural_stance(0.0)

func _aim_bone_direction(bname: String, child_name: String, desired_dir: Vector3) -> void:
	if skeleton == null or not _rest_pose_cache.has(bname) or not _rest_pose_cache.has(child_name):
		return
	var b_info: Dictionary = _rest_pose_cache[bname]
	var c_info: Dictionary = _rest_pose_cache[child_name]
	var b_idx: int = int(b_info["idx"])
	var b_rest: Transform3D = b_info["global_rest"] as Transform3D
	var c_rest: Transform3D = c_info["global_rest"] as Transform3D
	var rest_dir: Vector3 = (c_rest.origin - b_rest.origin).normalized()
	if rest_dir.length_squared() < 0.001:
		return
	var tgt: Vector3 = desired_dir.normalized()
	var world_delta := Quaternion(rest_dir, tgt)
	var rest_q: Quaternion = b_rest.basis.get_rotation_quaternion()
	var local_q: Quaternion = rest_q.inverse() * world_delta * rest_q
	skeleton.set_bone_pose_rotation(b_idx, local_q)

func _apply_natural_stance(t: float) -> void:
	if skeleton == null or stance_mode == &"none":
		return
	var breath: float = sin(t * 1.65) * 0.025
	match stance_mode:
		&"sovereign_ready":
			# Dignified regal standing stance: arms naturally lowered at sides, sword held low-ready, shield braced cleanly at hip
			_aim_bone_direction("upper_arm.R", "lower_arm.R", Vector3(-0.15, -0.98, -0.10))
			_aim_bone_direction("lower_arm.R", "hand.R", Vector3(-0.08, -0.84, -0.52))
			_aim_bone_direction("upper_arm.L", "lower_arm.L", Vector3(0.16, -0.97, -0.14))
			_aim_bone_direction("lower_arm.L", "hand.L", Vector3(0.06, -0.80, -0.58))
		&"councilor_formal":
			# Dignified aristocratic standing stance: arms naturally down at sides, forearms gently folded forward
			_aim_bone_direction("upper_arm.R", "lower_arm.R", Vector3(-0.14, -0.98, -0.10))
			_aim_bone_direction("lower_arm.R", "hand.R", Vector3(0.26, -0.78, -0.56))
			_aim_bone_direction("upper_arm.L", "lower_arm.L", Vector3(0.14, -0.98, -0.10))
			_aim_bone_direction("lower_arm.L", "hand.L", Vector3(-0.26, -0.78, -0.56))
		&"halberd_guard":
			# Marshal standing at attention holding halberd upright in right hand, left arm relaxed at side
			_aim_bone_direction("upper_arm.R", "lower_arm.R", Vector3(-0.22, -0.90, -0.36))
			_aim_bone_direction("lower_arm.R", "hand.R", Vector3(-0.08, -0.15, -0.98))
			_aim_bone_direction("upper_arm.L", "lower_arm.L", Vector3(0.12, -0.98, -0.08))
			_aim_bone_direction("lower_arm.L", "hand.L", Vector3(-0.18, -0.84, -0.50))
	if _rest_pose_cache.has("chest"):
		var ch_idx: int = int((_rest_pose_cache["chest"] as Dictionary)["idx"])
		skeleton.set_bone_pose_rotation(ch_idx, Quaternion.from_euler(Vector3(breath, 0.0, 0.0)))

func _collect_rig_nodes(node: Node) -> void:
	if node is Skeleton3D and skeleton == null:
		skeleton = node as Skeleton3D
	elif node is AnimationPlayer and anim_player == null:
		anim_player = node as AnimationPlayer
	elif node is MeshInstance3D:
		_mesh_instances.append(node as MeshInstance3D)
	for child: Node in node.get_children():
		_collect_rig_nodes(child)

func _create_socket_hierarchy() -> void:
	# Right Hand Weapon Socket: Skeleton3D -> BoneAttachment3D -> GripOffset -> WeaponMount
	right_socket = _attach_socket(&"weapon_socket_r", "RightHandSocket")
	right_grip_offset = Node3D.new()
	right_grip_offset.name = "RightGripOffset"
	right_socket.add_child(right_grip_offset)
	right_weapon_mount = Node3D.new()
	right_weapon_mount.name = "RightWeaponMount"
	right_weapon_mount.scale = Vector3.ONE
	right_grip_offset.add_child(right_weapon_mount)

	# Left Hand Shield / Standard Socket
	left_socket = _attach_socket(&"weapon_socket_l", "LeftHandSocket")
	left_grip_offset = Node3D.new()
	left_grip_offset.name = "LeftGripOffset"
	left_socket.add_child(left_grip_offset)
	left_weapon_mount = Node3D.new()
	left_weapon_mount.name = "LeftWeaponMount"
	left_weapon_mount.scale = Vector3.ONE
	left_grip_offset.add_child(left_weapon_mount)

	# Back Holster Socket
	back_socket = _attach_socket(&"back_socket", "BackSocket")
	back_weapon_mount = Node3D.new()
	back_weapon_mount.name = "BackWeaponMount"
	back_weapon_mount.scale = Vector3.ONE
	back_socket.add_child(back_weapon_mount)

func _attach_socket(bone_name: StringName, node_name: String) -> BoneAttachment3D:
	var ba := BoneAttachment3D.new()
	ba.name = node_name
	ba.bone_name = String(bone_name)
	var idx: int = skeleton.find_bone(String(bone_name))
	if idx >= 0:
		ba.bone_idx = idx
	skeleton.add_child(ba)
	return ba

func equip_weapon(weapon: WeaponData) -> bool:
	if weapon == null or skeleton == null:
		return false
	var is_left: bool = (weapon.socket_bone == &"weapon_socket_l")
	var grip: Node3D = left_grip_offset if is_left else right_grip_offset
	var mount: Node3D = left_weapon_mount if is_left else right_weapon_mount
	if grip == null or mount == null:
		return false

	for old_child: Node in mount.get_children():
		old_child.queue_free()

	var w_inst: Node3D = load_glb_instance(weapon.mesh_path)
	if w_inst == null:
		return false
	w_inst.name = weapon.weapon_id
	w_inst.scale = Vector3.ONE
	mount.scale = Vector3.ONE
	grip.position = weapon.grip_offset_pos
	grip.rotation_degrees = weapon.grip_offset_rot_deg
	mount.add_child(w_inst)

	# Standard TipMarker / MuzzlePoint inside weapon mount (Rule #104)
	var tip := Marker3D.new()
	tip.name = "TipMarker"
	tip.position = Vector3(0.0, 0.0, -weapon.reach_meters * 0.65)
	mount.add_child(tip)

	if is_left:
		equipped_left = weapon
	else:
		equipped_right = weapon
	Events.weapon_equipped.emit(weapon.weapon_id, "left" if is_left else "right")
	return true

func play_anim(anim_name: StringName, force_restart: bool = false) -> void:
	if anim_player == null:
		return
	var target: String = String(anim_name)
	if not anim_player.has_animation(target):
		# Try without -loop suffix fallback
		var alt: String = target.replace("-loop", "")
		if anim_player.has_animation(alt):
			target = alt
		else:
			return
	if not force_restart and _current_anim == StringName(target) and anim_player.is_playing():
		return
	var anim: Animation = anim_player.get_animation(target)
	if anim != null and target.ends_with("-loop"):
		anim.loop_mode = Animation.LOOP_LINEAR
	anim_player.play(target, 0.12)
	_current_anim = StringName(target)

func apply_spring_recoil(impulse: Vector3) -> void:
	_recoil_vel += impulse

func trigger_hit_flash() -> void:
	_flash_timer = 0.12
	for mi: MeshInstance3D in _mesh_instances:
		if is_instance_valid(mi):
			mi.set_instance_shader_parameter(&"flash_amount", 1.0)

func _physics_process(delta: float) -> void:
	if stance_mode != &"none":
		_stance_phase += delta
		_apply_natural_stance(_stance_phase)

	# Damped harmonic spring recoil on GripOffset (Rule #106)
	if right_grip_offset != null and equipped_right != null:
		var stiffness: float = 180.0
		var damping: float = 18.0
		var accel: Vector3 = -stiffness * _recoil_offset - damping * _recoil_vel
		_recoil_vel += accel * delta
		_recoil_offset += _recoil_vel * delta
		if _recoil_offset.length() < 0.0005 and _recoil_vel.length() < 0.0005:
			_recoil_offset = Vector3.ZERO
			_recoil_vel = Vector3.ZERO
		right_grip_offset.position = equipped_right.grip_offset_pos + _recoil_offset

	if _flash_timer > 0.0:
		_flash_timer = maxf(0.0, _flash_timer - delta)
		if is_zero_approx(_flash_timer):
			for mi: MeshInstance3D in _mesh_instances:
				if is_instance_valid(mi):
					mi.set_instance_shader_parameter(&"flash_amount", 0.0)

func measure_hand_to_weapon_distance(hand: String = "right") -> float:
	## Exact QA metric: Euclidean distance (m) between skeleton socket bone pose and WeaponMount grip origin.
	if skeleton == null:
		return 999.0
	var bname: String = "weapon_socket_l" if hand == "left" else "weapon_socket_r"
	var mount: Node3D = left_weapon_mount if hand == "left" else right_weapon_mount
	var ba: BoneAttachment3D = left_socket if hand == "left" else right_socket
	if mount == null or ba == null:
		return 999.0
	var bidx: int = skeleton.find_bone(bname)
	if bidx < 0:
		return 999.0
	var bone_world: Vector3 = skeleton.global_transform * skeleton.get_bone_global_pose(bidx).origin
	var mount_world: Vector3 = mount.global_position
	return bone_world.distance_to(mount_world)
