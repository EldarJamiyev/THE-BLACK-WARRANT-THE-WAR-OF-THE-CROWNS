class_name WeaponSocketRig
extends Node3D
## WeaponSocketRig — Strict Godot 4.8 BoneAttachment3D -> GripOffset -> WeaponMount + Native Mixamo AnimationTree.
## Drives all 28-bone combat rigs via real motion-captured Mixamo clips (`mixamo_medieval_library.glb`)
## with upper-body bone-masked AnimationNodeBlend2 (zero procedural GDScript Euler swing/block bone hacks!).

const MIXAMO_LIB_PATH: String = "res://assets/animations/mixamo_medieval_library.glb"
const _SkeletonLOD := preload("res://src/rigging/skeleton_lod_manager.gd")
const _FootIK := preload("res://src/rigging/foot_ik_controller.gd")
const _ClothSpring := preload("res://src/rigging/cloth_spring_controller.gd")
const _RigCal := preload("res://src/rigging/rig_material_calibrator.gd")
const _RigMixamo := preload("res://src/rigging/rig_mixamo_helper.gd")

const ANIM_IDLE: StringName = &"mixamo/idle_combat"
const ANIM_IDLE_COMBAT: StringName = &"mixamo/idle_combat"
const ANIM_IDLE_CALM: StringName = &"mixamo/idle_calm"
const ANIM_WALK: StringName = &"mixamo/walk"
const ANIM_WALK_COMBAT: StringName = &"mixamo/walk_combat"
const ANIM_RUN: StringName = &"mixamo/run"
const ANIM_RUN_COMBAT: StringName = &"mixamo/run_combat"
const ANIM_STRAFE_LEFT: StringName = &"mixamo/strafe_left"
const ANIM_STRAFE_RIGHT: StringName = &"mixamo/strafe_right"
const ANIM_ATTACK: StringName = &"mixamo/slash_left"
const ANIM_SLASH_LEFT: StringName = &"mixamo/slash_left"
const ANIM_SLASH_RIGHT: StringName = &"mixamo/slash_right"
const ANIM_OVERHEAD: StringName = &"mixamo/overhead"
const ANIM_THRUST: StringName = &"mixamo/thrust"
const ANIM_BLOCK: StringName = &"mixamo/shield_block"
const ANIM_FLINCH: StringName = &"mixamo/hit_react"
const ANIM_BATTLECRY: StringName = &"mixamo/battlecry"
const ANIM_RANGED_AIM: StringName = &"mixamo/ranged_aim"
const ANIM_DEATH: StringName = &"mixamo/death_flat"
const ANIM_GRIP: StringName = &"Grip_Pose"

const UPPER_BODY_MASK_BONES: Array[String] = [
	"spine", "chest", "neck", "head",
	"shoulder.L", "upper_arm.L", "lower_arm.L", "hand.L", "weapon_socket_l",
	"shoulder.R", "upper_arm.R", "lower_arm.R", "hand.R", "weapon_socket_r",
	"back_socket"
]

const LOOPING_MIXAMO_CLIPS: Array[String] = [
	"idle_calm", "idle_combat", "walk", "walk_combat", "run", "run_combat",
	"strafe_left", "strafe_right", "shield_block", "ranged_aim"
]

static var _glb_template_cache: Dictionary = {}
static var _mixamo_raw_anims: Dictionary = {}
static var _mixamo_loaded: bool = false
static var _armor_shader: Shader = null
static var _cape_shader: Shader = null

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
var is_keep_sheathed: bool = false

var _has_mixamo: bool = false
var _is_dead_anim: bool = false
var _anim_tree: AnimationTree = null
var _anim_tick_interval: float = 0.0
var _anim_tick_accum: float = 0.0
var _lod_bucket_mod: int = 1
var _lod_bucket_id: int = 0
var _dropped_right_weapon: Node3D = null
var _dropped_left_weapon: Node3D = null
var _lower_anim_node: AnimationNodeAnimation = null
var _upper_anim_node: AnimationNodeAnimation = null
var _upper_blend_node: AnimationNodeBlend2 = null
var _lower_clip: StringName = &"mixamo/idle_calm"
var _upper_clip: StringName = &"mixamo/idle_combat"
var _upper_weight: float = 0.0
var _last_attack_trigger_phase: int = -1
var _last_attack_trigger_dir: int = -1

var _head_hidden: bool = false
var _cape_mesh_node: MeshInstance3D = null
var foot_ik: Node = null
var cloth_spring: Node = null
var _mesh_instances: Array[MeshInstance3D] = []
var _flash_timer: float = 0.0
var court_adduction_stance: int = -1
var _recoil_offset: Vector3 = Vector3.ZERO
var _recoil_vel: Vector3 = Vector3.ZERO
var _current_anim: StringName = &""
var _stance_phase: float = 0.0
var _rest_pose_cache: Dictionary = {}
var _combat_pose_active: bool = false
var _combat_pose_phase: int = 0
var _combat_pose_dir: int = 0
var _combat_pose_t: float = 0.0
var _combat_has_shield: bool = true

static func clear_template_cache() -> void:
	for k: String in _glb_template_cache.keys():
		var n: Variant = _glb_template_cache[k]
		if n is Node and is_instance_valid(n):
			(n as Node).free()
	_glb_template_cache.clear()
	_mixamo_raw_anims.clear()
	_mixamo_loaded = false
	_RigMixamo.clear_cache()
	_SkeletonLOD.clear_proxy_cache()

static func load_glb_instance(res_path: String) -> Node3D:
	return _RigMixamo.load_glb_instance(res_path)

static func _ensure_mixamo_cache_loaded() -> void:
	_RigMixamo.ensure_cache_loaded()

static func _find_anim_player_recursive(n: Node) -> AnimationPlayer:
	return _RigMixamo.find_anim_player_recursive(n)

func has_mixamo_library() -> bool:
	return _has_mixamo

func _exit_tree() -> void:
	_SkeletonLOD.unregister_rig(self)

func set_anim_paused(paused: bool) -> void:
	## Keeps AnimationTree active (never freezes/detaches GPU skinning) while switching to manual tick when paused.
	set_process(not paused)
	if _anim_tree != null:
		_anim_tree.callback_mode_process = AnimationTree.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL if paused else (
			AnimationTree.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL if (_anim_tick_interval > 0.0 or court_adduction_stance >= 0) else AnimationTree.ANIMATION_CALLBACK_MODE_PROCESS_PHYSICS
		)

func set_lod_schedule(hz: float, bucket_mod: int = 1, bucket_id: int = 0) -> void:
	_lod_bucket_mod = maxi(1, bucket_mod)
	_lod_bucket_id = clampi(bucket_id, 0, _lod_bucket_mod - 1)
	set_anim_tick_hz(hz)

func set_anim_tick_hz(hz: float) -> void:
	## Distance-based animation throttling (60 Hz near, 15-20 Hz far) — keeps full GPU skinning active with zero A-pose freezing!
	if _anim_tree == null or not _has_mixamo:
		return
	if court_adduction_stance >= 0:
		# Drive tree manually in _physics_process so apply_court_arm_adduction() ALWAYS runs AFTER AnimationTree evaluation!
		_anim_tick_interval = (1.0 / 60.0) if (hz <= 0.0 or hz >= 55.0) else (1.0 / clampf(hz, 6.0, 30.0))
		_anim_tree.callback_mode_process = AnimationTree.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
		return
	if hz <= 0.0 or hz >= 55.0:
		_anim_tick_interval = 0.0
		_anim_tree.callback_mode_process = AnimationTree.ANIMATION_CALLBACK_MODE_PROCESS_PHYSICS
	else:
		_anim_tick_interval = 1.0 / clampf(hz, 6.0, 30.0)
		_anim_tree.callback_mode_process = AnimationTree.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL

func calibrate_medieval_materials(hide_baked_weapon_mats: bool = false) -> void:
	_RigCal.calibrate_medieval_materials(_mesh_instances, hide_baked_weapon_mats)

func get_dropped_left_weapon() -> Node3D:
	return _dropped_left_weapon

func get_dropped_right_weapon() -> Node3D:
	return _dropped_right_weapon

func clear_dropped_weapons() -> void:
	if _dropped_right_weapon != null and is_instance_valid(_dropped_right_weapon):
		_dropped_right_weapon.queue_free()
	_dropped_right_weapon = null
	if _dropped_left_weapon != null and is_instance_valid(_dropped_left_weapon):
		_dropped_left_weapon.queue_free()
	_dropped_left_weapon = null

func drop_weapons_on_death(world_parent: Node3D = null) -> void:
	var target_parent: Node3D = world_parent if (world_parent != null and is_instance_valid(world_parent)) else (get_parent() as Node3D)
	if target_parent == null:
		return
	var r_off: Vector3 = global_transform.basis.x * 0.48 + global_transform.basis.z * 0.30
	var r_drop: RigidBody3D = _RigCal.create_dropped_weapon_body(
		right_weapon_mount, self, target_parent, "DroppedRightWeapon",
		Vector3(0.18, 0.92, 0.08), 1.6, r_off, 0.45,
		global_transform.basis.x * 0.35 + Vector3(0.0, -0.25, 0.0)
	)
	if r_drop != null:
		_dropped_right_weapon = r_drop
	var l_off: Vector3 = -global_transform.basis.x * 0.56 + global_transform.basis.z * 0.22
	var l_drop: RigidBody3D = _RigCal.create_dropped_weapon_body(
		left_weapon_mount, self, target_parent, "DroppedLeftShield",
		Vector3(0.55, 0.85, 0.08), 3.2, l_off, -0.38,
		-global_transform.basis.x * 0.40 + Vector3(0.0, -0.35, 0.0)
	)
	if l_drop != null:
		_dropped_left_weapon = l_drop

func setup_character(glb_path: String, require_skeleton: bool = true) -> bool:
	character_glb_path = glb_path
	for child: Node in get_children():
		child.queue_free()
	clear_dropped_weapons()
	_mesh_instances.clear()
	skeleton = null
	anim_player = null
	_anim_tree = null
	_has_mixamo = false
	_is_dead_anim = false

	var char_root: Node3D = load_glb_instance(glb_path)
	if char_root == null:
		return false
	char_root.name = "CharacterModel"
	add_child(char_root)

	_collect_rig_nodes(char_root)
	calibrate_medieval_materials(false)
	if skeleton == null:
		if require_skeleton and not glb_path.contains("_engineer") and not glb_path.contains("_chancellor"):
			DebugLog.error("WeaponSocketRig", "No Skeleton3D found inside %s" % glb_path)
			return false
		return true

	skeleton.unique_name_in_owner = true
	_cache_bone_rests()
	_create_socket_hierarchy()
	_add_ground_contact_shadow()

	# Attach shared Mixamo mocap AnimationLibrary + AnimationTree to all 28-bone combat skeletons
	if skeleton.find_bone("pelvis") >= 0:
		_attach_mixamo_animation_tree(char_root)

	if _has_mixamo:
		set_mixamo_layers(ANIM_IDLE_CALM, ANIM_IDLE_COMBAT, 0.0)
	else:
		play_anim(&"Idle-loop")
		if anim_player != null and anim_player.is_playing():
			anim_player.seek(randf() * maxf(0.1, anim_player.current_animation_length), true)
	skeleton.force_update_all_bone_transforms()
	if right_socket != null:
		right_socket.on_skeleton_update()
	if left_socket != null:
		left_socket.on_skeleton_update()
	_attach_secondary_rig_controllers()
	_SkeletonLOD.attach_shadow_proxy_to_rig(self)
	_SkeletonLOD.register_rig(self)
	return true

func _attach_secondary_rig_controllers() -> void:
	if foot_ik != null and is_instance_valid(foot_ik):
		foot_ik.queue_free()
	foot_ik = _FootIK.new()
	foot_ik.name = "FootIKController"
	add_child(foot_ik)
	foot_ik.call("setup", self, skeleton)

	if cloth_spring != null and is_instance_valid(cloth_spring):
		cloth_spring.queue_free()
	cloth_spring = _ClothSpring.new()
	cloth_spring.name = "ClothSpringController"
	add_child(cloth_spring)
	cloth_spring.call("setup", self, skeleton, _cape_mesh_node)

func set_wind_vector(wind: Vector3) -> void:
	if cloth_spring != null and is_instance_valid(cloth_spring):
		cloth_spring.call("set_wind_vector", wind)

func step_secondary_motion(delta: float, observer_pos: Vector3) -> void:
	if foot_ik != null and is_instance_valid(foot_ik):
		foot_ik.call("update_grounding", delta, observer_pos, _is_dead_anim)
	if cloth_spring != null and is_instance_valid(cloth_spring):
		if _cape_mesh_node != null:
			cloth_spring.call("set_cape_mesh", _cape_mesh_node)
		cloth_spring.call("step_spring", delta, observer_pos, _is_dead_anim)

func _attach_mixamo_animation_tree(char_root: Node3D) -> void:
	var res: Dictionary = _RigMixamo.attach_animation_tree(char_root, skeleton, anim_player)
	if not bool(res.get("ok", false)):
		return
	anim_player = res["anim_player"] as AnimationPlayer
	_anim_tree = res["anim_tree"] as AnimationTree
	_lower_anim_node = res["lower_node"] as AnimationNodeAnimation
	_upper_anim_node = res["upper_node"] as AnimationNodeAnimation
	_upper_blend_node = res["blend_node"] as AnimationNodeBlend2
	_has_mixamo = true

func set_mixamo_layers(lower_anim: StringName, upper_anim: StringName = &"", upper_weight: float = 0.0, restart_upper: bool = false) -> void:
	if not _has_mixamo or _anim_tree == null:
		return
	if not lower_anim.is_empty() and anim_player.has_animation(lower_anim):
		if _lower_clip != lower_anim:
			_lower_clip = lower_anim
			_lower_anim_node.animation = lower_anim
	if not upper_anim.is_empty() and anim_player.has_animation(upper_anim):
		if _upper_clip != upper_anim or restart_upper:
			_upper_clip = upper_anim
			_upper_anim_node.animation = upper_anim
	_upper_weight = clampf(upper_weight, 0.0, 1.0)
	_anim_tree.set("parameters/upper_blend/blend_amount", _upper_weight)

func sample_mixamo_pose(clip_name: String, norm_t: float) -> bool:
	## Deterministic headless QA / turntable sampler: evaluates exact Mixamo clip at normalized time t in [0..1]
	## without ever deactivating AnimationTree.
	if not _has_mixamo or anim_player == null or skeleton == null:
		return false
	var full_name: StringName = StringName("mixamo/" + clip_name) if not clip_name.begins_with("mixamo/") else StringName(clip_name)
	if not anim_player.has_animation(full_name):
		return false
	var a: Animation = anim_player.get_animation(full_name)
	if a == null:
		return false
	if _anim_tree != null:
		_anim_tree.callback_mode_process = AnimationTree.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
		if _lower_anim_node != null:
			_lower_anim_node.animation = full_name
		_anim_tree.set("parameters/upper_blend/blend_amount", 0.0)
	anim_player.stop()
	anim_player.play(full_name, 0.0)
	var seek_t: float = clampf(norm_t, 0.0, 1.0) * maxf(0.001, a.length)
	anim_player.seek(seek_t, true, true)
	anim_player.advance(0.0)
	skeleton.force_update_all_bone_transforms()
	if right_socket != null:
		right_socket.on_skeleton_update()
	if left_socket != null:
		left_socket.on_skeleton_update()
	_sync_cape_to_chest(clip_name == "death_flat" and norm_t >= 0.35)
	return true

func _sync_cape_to_chest(is_fallen: bool) -> void:
	_RigCal.sync_cape_to_chest(_cape_mesh_node, skeleton, is_fallen or _is_dead_anim or _head_hidden)

func resume_mixamo_tree() -> void:
	if _has_mixamo and _anim_tree != null:
		_anim_tree.active = true

func play_mixamo_death() -> void:
	_is_dead_anim = true
	_combat_pose_active = false
	stance_mode = &"none"
	_sync_cape_to_chest(true)
	if _has_mixamo and anim_player != null:
		if _anim_tree != null and _lower_anim_node != null:
			_anim_tick_interval = 0.0
			_anim_tree.callback_mode_process = AnimationTree.ANIMATION_CALLBACK_MODE_PROCESS_PHYSICS
			_lower_anim_node.animation = ANIM_DEATH
			if _upper_anim_node != null:
				_upper_anim_node.animation = ANIM_DEATH
			_anim_tree.set("parameters/upper_blend/blend_amount", 0.0)
			_anim_tree.advance(0.0)
		else:
			anim_player.speed_scale = 2.0
			anim_player.play(ANIM_DEATH, 0.08)
		_current_anim = ANIM_DEATH

func _add_ground_contact_shadow() -> void:
	add_child(_RigCal.build_ground_contact_shadow())

func _cache_bone_rests() -> void:
	_rest_pose_cache.clear()
	if skeleton == null:
		return
	for i: int in range(skeleton.get_bone_count()):
		_rest_pose_cache[skeleton.get_bone_name(i)] = {
			"idx": i,
			"global_rest": skeleton.get_bone_global_rest(i)
		}

func apply_armor_palette(base_col: Color, metallic: float = 0.74, roughness: float = 0.40, trim_col: Color = Color(0.74, 0.58, 0.28)) -> void:
	_RigCal.apply_armor_palette(_mesh_instances, base_col, metallic, roughness, trim_col)

func apply_character_regalia(archetype: StringName) -> void:
	if skeleton == null:
		return
	var chest_att: BoneAttachment3D = _attach_socket(&"chest", "RegaliaChest")
	match archetype:
		&"cedric":
			_add_flowing_cape(chest_att, Color(0.10, 0.105, 0.12), Color(0.36, 0.09, 0.10), 1.22, 0.58)
		&"black_banner":
			_add_flowing_cape(chest_att, Color(0.10, 0.11, 0.13), Color(0.38, 0.10, 0.10), 1.10, 0.52)
		&"hostile":
			_add_flowing_cape(chest_att, Color(0.34, 0.09, 0.09), Color(0.14, 0.06, 0.06), 1.10, 0.52)

func _add_flowing_cape(_chest_att: BoneAttachment3D, outer_col: Color, inner_col: Color, length: float, width: float) -> void:
	var cape: MeshInstance3D = _RigCal.build_flowing_cape(outer_col, inner_col, length, width)
	add_child(cape)
	_cape_mesh_node = cape

func get_cape_max_back_extent() -> float:
	if _cape_mesh_node == null or not is_instance_valid(_cape_mesh_node) or _cape_mesh_node.mesh == null:
		return 0.0
	var aabb: AABB = _cape_mesh_node.mesh.get_aabb()
	return absf(aabb.position.z) + absf(_cape_mesh_node.position.z)

func set_cape_motion(speed_ratio: float) -> void:
	_RigCal.set_cape_motion(_cape_mesh_node, speed_ratio)

func set_head_visible(vis: bool) -> void:
	set_first_person_culled(not vis)

func set_first_person_culled(culled: bool) -> void:
	if _head_hidden == culled:
		return
	_head_hidden = culled
	var shadow_mode: GeometryInstance3D.ShadowCastingSetting = (
		GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY if culled
		else GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	)
	for mi: MeshInstance3D in _mesh_instances:
		if is_instance_valid(mi):
			mi.cast_shadow = shadow_mode
	if _cape_mesh_node != null and is_instance_valid(_cape_mesh_node):
		_cape_mesh_node.visible = not culled
	if right_weapon_mount != null and is_instance_valid(right_weapon_mount):
		right_weapon_mount.visible = (not culled) and (not is_keep_sheathed)
	if left_weapon_mount != null and is_instance_valid(left_weapon_mount):
		left_weapon_mount.visible = (not culled) and (not is_keep_sheathed)

func setup_locomotion_blend_tree() -> void:
	if _has_mixamo:
		resume_mixamo_tree()
		return
	if anim_player != null:
		anim_player.callback_mode_process = AnimationPlayer.ANIMATION_CALLBACK_MODE_PROCESS_PHYSICS
		play_anim(&"Idle-loop")

func set_combat_upper_body_pose(active_combat: bool, phase: int = 0, attack_dir: int = 0, norm_t: float = 0.0, has_shield: bool = true) -> void:
	_combat_pose_active = active_combat; _combat_pose_phase = phase; _combat_pose_dir = attack_dir
	_combat_pose_t = clampf(norm_t, 0.0, 1.0); _combat_has_shield = has_shield
	if not _has_mixamo or _is_dead_anim:
		return
	if not active_combat:
		_last_attack_trigger_phase = -1
		set_mixamo_layers(_lower_clip, ANIM_RANGED_AIM if stance_mode == &"crossbow_aim" else ANIM_IDLE_COMBAT, 1.0 if stance_mode == &"crossbow_aim" else 0.0)
		return
	var r: Dictionary = _RigMixamo.resolve_combat_upper_clip(phase, attack_dir, _last_attack_trigger_phase, _last_attack_trigger_dir)
	_last_attack_trigger_phase = int(r["phase"]); _last_attack_trigger_dir = int(r["dir"])
	set_mixamo_layers(_lower_clip, r["upper"] as StringName, 1.0, bool(r["restart"]))

func update_locomotion_blend(speed_ratio: float) -> void:
	if _is_dead_anim:
		return
	var sr: float = clampf(speed_ratio, 0.0, 1.0)
	if _has_mixamo:
		resume_mixamo_tree()
		var lower_target: StringName = _RigMixamo.resolve_locomotion_lower_clip(sr, _combat_pose_active)
		var want_w: float = 1.0 if (_combat_pose_active or stance_mode == &"crossbow_aim") else 0.0
		var want_u: StringName = ANIM_RANGED_AIM if (stance_mode == &"crossbow_aim" and not _combat_pose_active) else _upper_clip
		set_mixamo_layers(lower_target, want_u, want_w)
		return
	play_anim(&"Run-loop" if sr > 0.68 else (&"Walk-loop" if sr > 0.06 else &"Idle-loop"))

func get_leg_bone_rotation(bone_name: String = "thigh.L") -> Quaternion:
	if skeleton == null:
		return Quaternion.IDENTITY
	var idx: int = skeleton.find_bone(bone_name)
	if idx < 0:
		return Quaternion.IDENTITY
	return skeleton.get_bone_pose_rotation(idx)

func set_keep_sheathed(sheathed: bool) -> void:
	is_keep_sheathed = sheathed
	if right_weapon_mount != null:
		right_weapon_mount.visible = not sheathed
	if left_weapon_mount != null:
		left_weapon_mount.visible = not sheathed

func get_upper_arm_angle_from_vertical_deg() -> float:
	if skeleton == null:
		return 0.0
	skeleton.force_update_all_bone_transforms()
	var sum_deg: float = 0.0
	var cnt: int = 0
	for pair: Array in [["upper_arm.L", "lower_arm.L"], ["upper_arm.R", "lower_arm.R"]]:
		var bi: int = skeleton.find_bone(str(pair[0]))
		var ci: int = skeleton.find_bone(str(pair[1]))
		if bi >= 0 and ci >= 0:
			var p0: Vector3 = skeleton.get_bone_global_pose(bi).origin
			var p1: Vector3 = skeleton.get_bone_global_pose(ci).origin
			var d: Vector3 = (p1 - p0).normalized()
			if d.length_squared() > 0.01:
				sum_deg += rad_to_deg(acos(clampf(d.dot(Vector3.DOWN), -1.0, 1.0)))
				cnt += 1
	return (sum_deg / float(cnt)) if cnt > 0 else 0.0

func set_stance_mode(mode: StringName) -> void:
	stance_mode = mode
	if _has_mixamo and not _is_dead_anim:
		resume_mixamo_tree()
		match mode:
			&"keep_relaxed", &"councilor_formal":
				set_mixamo_layers(ANIM_IDLE_CALM, ANIM_IDLE_CALM, 0.0)
			&"crossbow_aim":
				set_mixamo_layers(ANIM_RANGED_AIM, ANIM_RANGED_AIM, 1.0)
			&"shieldwall_brace":
				set_mixamo_layers(ANIM_IDLE_COMBAT, ANIM_BLOCK, 1.0)
			&"sovereign_ready", &"halberd_guard":
				set_mixamo_layers(ANIM_IDLE_COMBAT, ANIM_IDLE_COMBAT, 1.0)
			_:
				set_mixamo_layers(ANIM_IDLE_CALM, ANIM_IDLE_CALM, 0.0)
		return
	if mode == &"councilor_formal":
		if anim_player != null and anim_player.has_animation("Idle-loop"):
			play_anim(&"Idle-loop")
			return
	if mode != &"none" and anim_player != null:
		anim_player.stop()
		_apply_courtier_stance(0.0)

func set_court_adduction_stance(stance_idx: int) -> void:
	court_adduction_stance = stance_idx
	if stance_idx >= 0:
		if _anim_tree != null and _has_mixamo and _anim_tree.callback_mode_process != AnimationTree.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL:
			_anim_tick_interval = 1.0 / 60.0
			_anim_tree.callback_mode_process = AnimationTree.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
		apply_court_arm_adduction(stance_idx)

func apply_court_arm_adduction(stance_idx: int) -> void:
	_RigCal.apply_court_arm_adduction(skeleton, _rest_pose_cache, stance_idx)

func _aim_bone_direction(bname: String, child_name: String, desired_dir: Vector3) -> void:
	_RigCal.aim_bone_direction(skeleton, _rest_pose_cache, bname, child_name, desired_dir)

func _apply_courtier_stance(t: float) -> void:
	if not _has_mixamo:
		_RigCal.apply_courtier_stance(skeleton, _rest_pose_cache, stance_mode, t)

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
	right_socket = _attach_socket(&"weapon_socket_r", "RightHandSocket")
	right_grip_offset = Node3D.new()
	right_grip_offset.name = "RightGripOffset"
	right_socket.add_child(right_grip_offset)
	right_weapon_mount = Node3D.new()
	right_weapon_mount.name = "RightWeaponMount"
	right_weapon_mount.scale = Vector3.ONE
	right_grip_offset.add_child(right_weapon_mount)

	left_socket = _attach_socket(&"weapon_socket_l", "LeftHandSocket")
	left_grip_offset = Node3D.new()
	left_grip_offset.name = "LeftGripOffset"
	left_socket.add_child(left_grip_offset)
	left_weapon_mount = Node3D.new()
	left_weapon_mount.name = "LeftWeaponMount"
	left_weapon_mount.scale = Vector3.ONE
	left_grip_offset.add_child(left_weapon_mount)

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
	w_inst.scale = Vector3.ONE * (0.82 if weapon.weapon_id == "wpn_kite_shield" else 1.0)
	mount.scale = Vector3.ONE
	grip.position = weapon.grip_offset_pos
	grip.rotation_degrees = weapon.grip_offset_rot_deg
	mount.add_child(w_inst)
	if weapon.weapon_id == "wpn_kite_shield" or weapon.weapon_id == "wpn_black_banner_halberd" or weapon.weapon_id == "wpn_garamov_longsword":
		apply_matte_weapon_materials(w_inst)
	elif weapon.weapon_id == "wpn_war_standard":
		_apply_war_standard_cloth_shader(w_inst)
	if not is_left and character_glb_path.to_lower().contains("cedric"):
		calibrate_medieval_materials(true)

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

static func _apply_war_standard_cloth_shader(node: Node) -> void:
	_RigCal.apply_war_standard_cloth_shader(node)

static func apply_matte_weapon_materials(node: Node) -> void:
	_RigCal.apply_matte_weapon_materials(node)

func play_anim(anim_name: StringName, force_restart: bool = false) -> void:
	if _is_dead_anim:
		return
	if _has_mixamo:
		resume_mixamo_tree()
		var w_aim: float = 1.0 if stance_mode == &"crossbow_aim" else 0.0
		var u_aim: StringName = ANIM_RANGED_AIM if stance_mode == &"crossbow_aim" else ANIM_IDLE_COMBAT
		match anim_name:
			ANIM_IDLE, &"Idle-loop", &"Idle": set_mixamo_layers(ANIM_IDLE_COMBAT, ANIM_IDLE_COMBAT, 0.0)
			ANIM_IDLE_CALM: set_mixamo_layers(ANIM_IDLE_CALM, ANIM_IDLE_CALM, 0.0)
			ANIM_WALK, ANIM_WALK_COMBAT, &"Walk-loop", &"Walk": set_mixamo_layers(ANIM_WALK_COMBAT, u_aim, w_aim)
			ANIM_RUN, ANIM_RUN_COMBAT, &"Run-loop", &"Run": set_mixamo_layers(ANIM_RUN_COMBAT, u_aim, w_aim)
			ANIM_BLOCK, &"Block_Shieldwall": set_mixamo_layers(ANIM_IDLE_COMBAT, ANIM_BLOCK, 1.0)
			ANIM_ATTACK, ANIM_SLASH_LEFT, ANIM_SLASH_RIGHT, ANIM_OVERHEAD, ANIM_THRUST, &"Attack_Slash":
				set_mixamo_layers(ANIM_IDLE_COMBAT, anim_name if anim_player.has_animation(anim_name) else ANIM_SLASH_LEFT, 1.0, force_restart)
			ANIM_FLINCH, &"Hit_Flinch": set_mixamo_layers(_lower_clip, ANIM_FLINCH, 1.0, force_restart)
			ANIM_RANGED_AIM: set_mixamo_layers(ANIM_RANGED_AIM, ANIM_RANGED_AIM, 1.0)
			ANIM_BATTLECRY: set_mixamo_layers(ANIM_IDLE_COMBAT, ANIM_BATTLECRY, 1.0, force_restart)
			_:
				if anim_player.has_animation(anim_name):
					set_mixamo_layers(anim_name, anim_name, 0.0)
		_current_anim = anim_name
		return
	_current_anim = _RigMixamo.play_legacy_anim(anim_player, _current_anim, anim_name, force_restart)

func apply_spring_recoil(impulse: Vector3) -> void:
	_recoil_vel += impulse

func trigger_hit_flash() -> void:
	_flash_timer = 0.12
	for mi: MeshInstance3D in _mesh_instances:
		if is_instance_valid(mi) and mi.material_override is ShaderMaterial:
			mi.set_instance_shader_parameter(&"flash_amount", 1.0)

func _get_hand_weapon_dist(bone_name: String, mount: Node3D, socket: BoneAttachment3D) -> float:
	if skeleton == null or mount == null:
		return 999.0
	var h_idx: int = skeleton.find_bone(bone_name)
	if h_idx < 0:
		return 999.0
	skeleton.force_update_all_bone_transforms()
	if socket != null:
		socket.on_skeleton_update()
	return (skeleton.global_transform * skeleton.get_bone_global_pose(h_idx).origin).distance_to(mount.global_position)

func get_right_hand_to_weapon_world_dist() -> float:
	return _get_hand_weapon_dist("hand.R", right_weapon_mount, right_socket)

func get_left_hand_to_shield_world_dist() -> float:
	return _get_hand_weapon_dist("hand.L", left_weapon_mount, left_socket)

func get_shield_verticality_dot() -> float:
	if left_weapon_mount == null:
		return 0.0
	return absf(left_weapon_mount.global_transform.basis.y.normalized().dot(Vector3.UP))

func flatten_corpse_limbs() -> void:
	drop_weapons_on_death()
	if _has_mixamo:
		play_mixamo_death()
		return
	_combat_pose_active = false
	stance_mode = &"none"
	if anim_player != null and anim_player.is_playing():
		anim_player.stop()

func get_blade_combat_idle_up_forward_dot() -> float:
	if right_weapon_mount == null:
		return 0.0
	var blade_w: Vector3 = right_weapon_mount.global_transform.basis.y.normalized()
	var want_w: Vector3 = (global_transform.basis.orthonormalized() * Vector3(-0.22, 0.72, 0.66).normalized()).normalized()
	return blade_w.dot(want_w)

func get_shield_block_alignment_dot(cam_fwd: Vector3) -> float:
	if left_weapon_mount == null:
		return 0.0
	var armored_out: Vector3 = -left_weapon_mount.global_transform.basis.z.normalized()
	return (-armored_out).dot(cam_fwd.normalized())

func _process(delta: float) -> void:
	if not _has_mixamo and stance_mode != &"none" and stance_mode != &"councilor_formal":
		_stance_phase += delta
		_apply_courtier_stance(_stance_phase)

func _physics_process(delta: float) -> void:
	if _has_mixamo:
		var stepped_anim: bool = (_anim_tick_interval <= 0.0)
		if _anim_tick_interval > 0.0 and _anim_tree != null and _anim_tree.active:
			_anim_tick_accum += delta
			var bucket_due: bool = (_lod_bucket_mod <= 1) or ((_SkeletonLOD.get_global_frame_counter() % _lod_bucket_mod) == _lod_bucket_id)
			if _anim_tick_accum >= _anim_tick_interval and bucket_due:
				_anim_tree.advance(_anim_tick_accum)
				_anim_tick_accum = 0.0
				stepped_anim = true
		if stepped_anim:
			if court_adduction_stance >= 0 and not _is_dead_anim:
				apply_court_arm_adduction(court_adduction_stance)
			_sync_cape_to_chest(_is_dead_anim)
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
				if is_instance_valid(mi) and mi.material_override is ShaderMaterial:
					mi.set_instance_shader_parameter(&"flash_amount", 0.0)

func measure_hand_to_weapon_distance(hand: String = "right") -> float:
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
	skeleton.force_update_all_bone_transforms()
	ba.on_skeleton_update()
	var bone_world: Vector3 = skeleton.global_transform * skeleton.get_bone_global_pose(bidx).origin
	var mount_world: Vector3 = mount.global_position
	return bone_world.distance_to(mount_world)
