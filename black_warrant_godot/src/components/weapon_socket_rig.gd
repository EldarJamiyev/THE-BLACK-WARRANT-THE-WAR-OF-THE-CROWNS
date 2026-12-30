class_name WeaponSocketRig
extends Node3D
## WeaponSocketRig — Strict Godot 4.8 BoneAttachment3D -> GripOffset -> WeaponMount + Native Mixamo AnimationTree.
## Drives all 28-bone combat rigs via real motion-captured Mixamo clips (`mixamo_medieval_library.glb`)
## with upper-body bone-masked AnimationNodeBlend2 (zero procedural GDScript Euler swing/block bone hacks!).

const MIXAMO_LIB_PATH: String = "res://assets/animations/mixamo_medieval_library.glb"
const _SkeletonLOD := preload("res://src/rigging/skeleton_lod_manager.gd")
const _FootIK := preload("res://src/rigging/foot_ik_controller.gd")
const _ClothSpring := preload("res://src/rigging/cloth_spring_controller.gd")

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
	_SkeletonLOD.clear_proxy_cache()

static func load_glb_instance(res_path: String) -> Node3D:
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

static func _ensure_mixamo_cache_loaded() -> void:
	if _mixamo_loaded:
		return
	_mixamo_loaded = true
	var lib_scene: Node3D = load_glb_instance(MIXAMO_LIB_PATH)
	if lib_scene == null:
		DebugLog.warn("WeaponSocketRig", "Mixamo animation library missing: %s" % MIXAMO_LIB_PATH)
		return
	var ap: AnimationPlayer = _find_anim_player_recursive(lib_scene)
	if ap != null:
		for lib_name: StringName in ap.get_animation_library_list():
			var lib: AnimationLibrary = ap.get_animation_library(lib_name)
			if lib == null:
				continue
			for aname: StringName in lib.get_animation_list():
				var a: Animation = lib.get_animation(aname)
				if a != null:
					_mixamo_raw_anims[String(aname)] = a.duplicate(true)
	lib_scene.free()

static func _find_anim_player_recursive(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n as AnimationPlayer
	for c: Node in n.get_children():
		var found: AnimationPlayer = _find_anim_player_recursive(c)
		if found != null:
			return found
	return null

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
	## Runtime PBR shader/lighting calibration (never mutates .glb files on disk):
	##   1. Disables non-diegetic emissive glow (fixes Edric Stoneward's neon-green hands & stray emissives)
	##   2. Clamps forged steel roughness >= 0.34, metallic <= 0.78, and lifts crushed-black albedo floor >= 0.14
	##   3. Optionally hides duplicate baked sword surfaces (e.g. MAT_SWORD) when a live BoneAttachment3D weapon is mounted
	for mi: MeshInstance3D in _mesh_instances:
		if not is_instance_valid(mi) or mi.mesh == null:
			continue
		for s_i: int in range(mi.mesh.get_surface_count()):
			var smat: Material = mi.get_active_material(s_i)
			if smat is BaseMaterial3D:
				var bm: BaseMaterial3D = smat.duplicate() as BaseMaterial3D
				var mname: String = bm.resource_name.to_lower()
				if hide_baked_weapon_mats and (mname == "mat_sword" or mname.contains("baked_sword")):
					bm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
					bm.albedo_color = Color(0.0, 0.0, 0.0, 0.0)
					bm.emission_enabled = false
					mi.set_surface_override_material(s_i, bm)
					continue
				bm.emission_enabled = false
				if bm is StandardMaterial3D:
					(bm as StandardMaterial3D).emission_texture = null
				if bm.metallic > 0.55:
					bm.metallic = minf(bm.metallic, 0.74)
					bm.roughness = maxf(bm.roughness, 0.42)
					bm.metallic_specular = minf(bm.metallic_specular, 0.44)
					var max_c: float = maxf(bm.albedo_color.r, maxf(bm.albedo_color.g, bm.albedo_color.b))
					if max_c < 0.20:
						bm.albedo_color = Color(maxf(bm.albedo_color.r, 0.20), maxf(bm.albedo_color.g, 0.205), maxf(bm.albedo_color.b, 0.22), bm.albedo_color.a)
					if bm is StandardMaterial3D:
						var sm3: StandardMaterial3D = bm as StandardMaterial3D
						sm3.rim_enabled = true
						sm3.rim = 0.22
						sm3.rim_tint = 0.35
				else:
					bm.roughness = maxf(bm.roughness, 0.38)
					if mname.contains("cloak") or mname.contains("cape"):
						bm.metallic = 0.0
						bm.roughness = 0.88
				mi.set_surface_override_material(s_i, bm)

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
	## Detaches equipped sword & shield from bone sockets into independent world-root RigidBody3D
	## physics bodies that clatter flat onto the floor (max_y <= 0.18m, zero vertical tombstone weapons!).
	var target_parent: Node3D = world_parent if (world_parent != null and is_instance_valid(world_parent)) else (get_parent() as Node3D)
	if target_parent == null:
		return
	var floor_y: float = global_position.y
	if right_weapon_mount != null and right_weapon_mount.get_child_count() > 0:
		var r_drop := RigidBody3D.new()
		r_drop.name = "DroppedRightWeapon"
		r_drop.collision_layer = 0
		r_drop.collision_mask = 1
		r_drop.mass = 1.6
		r_drop.linear_damp = 4.5
		r_drop.angular_damp = 8.0
		r_drop.lock_rotation = true
		var r_col := CollisionShape3D.new()
		var r_box := BoxShape3D.new()
		# r_drop is pitched 88 deg around X so local Z becomes world Y (0.08m flat thickness -> rests at y ~= 0.05m!)
		r_box.size = Vector3(0.18, 0.92, 0.08)
		r_col.shape = r_box
		r_drop.add_child(r_col)
		target_parent.add_child(r_drop)
		for ch: Node in right_weapon_mount.get_children():
			ch.reparent(r_drop, false)
			if ch is Node3D:
				(ch as Node3D).position = Vector3.ZERO
				(ch as Node3D).rotation = Vector3.ZERO
		var r_pos: Vector3 = global_position + global_transform.basis.x * 0.48 + global_transform.basis.z * 0.30
		r_pos.y = floor_y + 0.07
		r_drop.global_position = r_pos
		r_drop.global_rotation = Vector3(deg_to_rad(88.0), global_rotation.y + 0.45, 0.0)
		r_drop.linear_velocity = global_transform.basis.x * 0.35 + Vector3(0.0, -0.25, 0.0)
		_dropped_right_weapon = r_drop
	if left_weapon_mount != null and left_weapon_mount.get_child_count() > 0:
		var l_drop := RigidBody3D.new()
		l_drop.name = "DroppedLeftShield"
		l_drop.collision_layer = 0
		l_drop.collision_mask = 1
		l_drop.mass = 3.2
		l_drop.linear_damp = 4.5
		l_drop.angular_damp = 8.0
		l_drop.lock_rotation = true
		var l_col := CollisionShape3D.new()
		var l_box := BoxShape3D.new()
		# l_drop is pitched 88 deg around X so local Z becomes world Y (0.08m flat thickness -> rests at y ~= 0.05m!)
		l_box.size = Vector3(0.55, 0.85, 0.08)
		l_col.shape = l_box
		l_drop.add_child(l_col)
		target_parent.add_child(l_drop)
		for ch2: Node in left_weapon_mount.get_children():
			ch2.reparent(l_drop, false)
			if ch2 is Node3D:
				(ch2 as Node3D).position = Vector3.ZERO
				(ch2 as Node3D).rotation = Vector3.ZERO
		var l_pos: Vector3 = global_position - global_transform.basis.x * 0.56 + global_transform.basis.z * 0.22
		l_pos.y = floor_y + 0.07
		l_drop.global_position = l_pos
		l_drop.global_rotation = Vector3(deg_to_rad(88.0), global_rotation.y - 0.38, 0.0)
		l_drop.linear_velocity = -global_transform.basis.x * 0.40 + Vector3(0.0, -0.35, 0.0)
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
	_ensure_mixamo_cache_loaded()
	if _mixamo_raw_anims.is_empty():
		return
	if anim_player == null:
		anim_player = AnimationPlayer.new()
		anim_player.name = "AnimationPlayer"
		char_root.add_child(anim_player)
	anim_player.callback_mode_process = AnimationPlayer.ANIMATION_CALLBACK_MODE_PROCESS_PHYSICS
	var ap_root: Node = anim_player.get_node_or_null(anim_player.root_node)
	if ap_root == null:
		ap_root = char_root
		anim_player.root_node = anim_player.get_path_to(ap_root)
	var skel_rel: String = String(ap_root.get_path_to(skeleton))

	var mix_lib := AnimationLibrary.new()
	for clip_key: String in _mixamo_raw_anims.keys():
		var src_a: Animation = _mixamo_raw_anims[clip_key] as Animation
		if src_a == null:
			continue
		var a: Animation = src_a.duplicate(true) as Animation
		a.loop_mode = Animation.LOOP_LINEAR if (clip_key in LOOPING_MIXAMO_CLIPS) else Animation.LOOP_NONE
		for t_i: int in range(a.get_track_count()):
			var tp: String = String(a.track_get_path(t_i))
			var colon: int = tp.find(":")
			if colon >= 0:
				var bone_sub: String = tp.substr(colon + 1)
				a.track_set_path(t_i, NodePath("%s:%s" % [skel_rel, bone_sub]))
		mix_lib.add_animation(StringName(clip_key), a)

	if anim_player.has_animation_library(&"mixamo"):
		anim_player.remove_animation_library(&"mixamo")
	anim_player.add_animation_library(&"mixamo", mix_lib)

	# Build native Godot 4.8 AnimationTree with upper-body BoneMask AnimationNodeBlend2
	var tree := AnimationTree.new()
	tree.name = "MixamoAnimTree"
	tree.callback_mode_process = AnimationTree.ANIMATION_CALLBACK_MODE_PROCESS_PHYSICS
	var blend_tree := AnimationNodeBlendTree.new()

	_lower_anim_node = AnimationNodeAnimation.new()
	_lower_anim_node.animation = ANIM_IDLE_CALM
	blend_tree.add_node(&"lower", _lower_anim_node, Vector2(-320, -60))

	_upper_anim_node = AnimationNodeAnimation.new()
	_upper_anim_node.animation = ANIM_IDLE_COMBAT
	blend_tree.add_node(&"upper", _upper_anim_node, Vector2(-320, 120))

	_upper_blend_node = AnimationNodeBlend2.new()
	_upper_blend_node.filter_enabled = true
	for bname: String in UPPER_BODY_MASK_BONES:
		_upper_blend_node.set_filter_path(NodePath("%s:%s" % [skel_rel, bname]), true)
	blend_tree.add_node(&"upper_blend", _upper_blend_node, Vector2(0, 20))

	blend_tree.connect_node(&"upper_blend", 0, &"lower")
	blend_tree.connect_node(&"upper_blend", 1, &"upper")
	blend_tree.connect_node(&"output", 0, &"upper_blend")

	tree.tree_root = blend_tree
	char_root.add_child(tree)
	tree.anim_player = tree.get_path_to(anim_player)
	tree.set("parameters/upper_blend/blend_amount", 0.0)
	tree.active = true
	_anim_tree = tree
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
	if _cape_mesh_node == null or not is_instance_valid(_cape_mesh_node):
		return
	if is_fallen or _is_dead_anim or _head_hidden:
		_cape_mesh_node.visible = false
		return
	_cape_mesh_node.visible = true
	if skeleton != null:
		var ch_idx: int = skeleton.find_bone("chest")
		if ch_idx >= 0:
			var ch_xf: Transform3D = skeleton.get_bone_global_pose(ch_idx)
			# Track chest yaw + gentle clamped back drape pitch so cape NEVER clips through torso in overhead twists
			# and NEVER floats detached as a stiff vertical plank during crouched shield_block!
			var ch_fwd: Vector3 = ch_xf.basis.z
			var horiz_fwd := Vector3(ch_fwd.x, 0.0, ch_fwd.z)
			var yaw: float = atan2(horiz_fwd.x, horiz_fwd.z) if horiz_fwd.length_squared() > 0.001 else 0.0
			var spine_up: Vector3 = ch_xf.basis.y.normalized()
			var lean_dot: float = clampf(spine_up.dot(horiz_fwd.normalized() if horiz_fwd.length_squared() > 0.001 else Vector3.BACK), -0.35, 0.55)
			var drape_pitch: float = -clampf(lean_dot * 0.30, -0.12, 0.22)
			var back_dir := Vector3(-sin(yaw), 0.0, -cos(yaw))
			# Cape mesh vertices already start at z = -0.15m behind origin; keep top flush with shoulder blades (+0.01m back).
			_cape_mesh_node.position = ch_xf.origin + Vector3(0.0, 0.14, 0.0) + back_dir * 0.01
			_cape_mesh_node.basis = (Basis(Vector3.UP, yaw) * Basis(Vector3.RIGHT, drape_pitch)).orthonormalized()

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
	var disc := MeshInstance3D.new()
	disc.name = "GroundContactShadow"
	var q := PlaneMesh.new()
	q.size = Vector2(1.05, 1.05)
	disc.mesh = q
	var grad := Gradient.new()
	grad.offsets = PackedFloat32Array([0.0, 0.52, 1.0])
	grad.colors = PackedColorArray([Color(0.02, 0.015, 0.01, 0.62), Color(0.02, 0.015, 0.01, 0.28), Color(0.02, 0.015, 0.01, 0.0)])
	var gtex := GradientTexture2D.new()
	gtex.gradient = grad
	gtex.fill = GradientTexture2D.FILL_RADIAL
	gtex.fill_from = Vector2(0.5, 0.5)
	gtex.fill_to = Vector2(0.5, 0.0)
	gtex.width = 32
	gtex.height = 32
	var smat := StandardMaterial3D.new()
	smat.albedo_texture = gtex
	smat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	smat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	smat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	disc.material_override = smat
	disc.position = Vector3(0.0, 0.025, 0.0)
	disc.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(disc)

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
	var tint := Color(
		clampf(base_col.r * 1.65, 0.16, 0.92),
		clampf(base_col.g * 1.65, 0.16, 0.92),
		clampf(base_col.b * 1.65, 0.16, 0.92),
		1.0
	)
	for mi: MeshInstance3D in _mesh_instances:
		if not is_instance_valid(mi) or mi.mesh == null:
			continue
		var has_textured_pbr: bool = false
		var surf_cnt: int = mi.mesh.get_surface_count()
		for s_i: int in range(surf_cnt):
			var smat: Material = mi.mesh.surface_get_material(s_i)
			if smat is StandardMaterial3D:
				var std_m: StandardMaterial3D = smat as StandardMaterial3D
				if std_m.albedo_texture != null or std_m.normal_texture != null or surf_cnt > 1:
					has_textured_pbr = true
					var dup: StandardMaterial3D = std_m.duplicate() as StandardMaterial3D
					var avg_luma: float = dup.albedo_color.r * 0.3 + dup.albedo_color.g * 0.59 + dup.albedo_color.b * 0.11
					var grade_w: float = 0.86 if avg_luma > 0.60 else 0.55
					dup.albedo_color = dup.albedo_color.lerp(dup.albedo_color * tint, grade_w)
					dup.metallic = minf(dup.metallic, 0.76)
					dup.roughness = maxf(dup.roughness, 0.40)
					mi.set_surface_override_material(s_i, dup)
		if has_textured_pbr:
			mi.material_override = null
			continue
		if _armor_shader == null:
			_armor_shader = load("res://shaders/medieval_armor.gdshader") as Shader
		if _armor_shader != null:
			var sm := ShaderMaterial.new()
			sm.shader = _armor_shader
			sm.set_shader_parameter("base_color", base_col)
			sm.set_shader_parameter("trim_color", trim_col)
			sm.set_shader_parameter("metallic_val", clampf(metallic, 0.0, 0.78))
			sm.set_shader_parameter("roughness_val", maxf(0.38, roughness))
			sm.set_shader_parameter("wear_amount", 0.48)
			var fnrm: Texture2D = Vault.load_pbr_tex("forged_steel", "normal")
			var frgh: Texture2D = Vault.load_pbr_tex("forged_steel", "roughness")
			if fnrm != null and frgh != null:
				sm.set_shader_parameter("normal_tex", fnrm)
				sm.set_shader_parameter("rough_tex", frgh)
				sm.set_shader_parameter("use_pbr_maps", true)
			mi.material_override = sm

func apply_character_regalia(archetype: StringName) -> void:
	if skeleton == null:
		return
	if _cape_shader == null:
		_cape_shader = load("res://shaders/cape_cloth.gdshader") as Shader
	var chest_att: BoneAttachment3D = _attach_socket(&"chest", "RegaliaChest")
	match archetype:
		&"eldar":
			# Custom sculpted Eldar Garamov GLB already includes its native dark heraldic cloak (skip duplicate procedural cape!)
			pass
		&"cedric":
			_add_flowing_cape(chest_att, Color(0.10, 0.105, 0.12), Color(0.36, 0.09, 0.10), 1.22, 0.58)
		&"black_banner":
			_add_flowing_cape(chest_att, Color(0.10, 0.11, 0.13), Color(0.38, 0.10, 0.10), 1.10, 0.52)
		&"hostile":
			_add_flowing_cape(chest_att, Color(0.34, 0.09, 0.09), Color(0.14, 0.06, 0.06), 1.10, 0.52)
		_:
			pass

func _add_flowing_cape(_chest_att: BoneAttachment3D, outer_col: Color, inner_col: Color, length: float, width: float) -> void:
	var cloak_len: float = minf(length, 0.98)
	var cloak_w: float = minf(width, 0.48)
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var cols: int = 8
	var rows: int = 10
	for r: int in range(rows):
		var v0: float = float(r) / float(rows)
		var v1: float = float(r + 1) / float(rows)
		var w0: float = lerpf(cloak_w * 0.64, cloak_w * 1.04, v0)
		var w1: float = lerpf(cloak_w * 0.64, cloak_w * 1.04, v1)
		var y0: float = -v0 * cloak_len
		var y1: float = -v1 * cloak_len
		var z0_base: float = -0.15 - v0 * 0.08
		var z1_base: float = -0.15 - v1 * 0.08
		for c: int in range(cols):
			var u0: float = float(c) / float(cols)
			var u1: float = float(c + 1) / float(cols)
			var pl00: float = sin(u0 * PI * 5.0) * 0.020 * v0
			var pl10: float = sin(u1 * PI * 5.0) * 0.020 * v0
			var pl01: float = sin(u0 * PI * 5.0) * 0.020 * v1
			var pl11: float = sin(u1 * PI * 5.0) * 0.020 * v1
			var p00 := Vector3((u0 - 0.5) * w0, y0, z0_base + pl00)
			var p10 := Vector3((u1 - 0.5) * w0, y0, z0_base + pl10)
			var p01 := Vector3((u0 - 0.5) * w1, y1, z1_base + pl01)
			var p11 := Vector3((u1 - 0.5) * w1, y1, z1_base + pl11)
			st.set_uv(Vector2(u0, v0)); st.set_normal(Vector3(0, 0, -1)); st.add_vertex(p00)
			st.set_uv(Vector2(u1, v0)); st.set_normal(Vector3(0, 0, -1)); st.add_vertex(p10)
			st.set_uv(Vector2(u1, v1)); st.set_normal(Vector3(0, 0, -1)); st.add_vertex(p11)
			st.set_uv(Vector2(u0, v0)); st.set_normal(Vector3(0, 0, -1)); st.add_vertex(p00)
			st.set_uv(Vector2(u1, v1)); st.set_normal(Vector3(0, 0, -1)); st.add_vertex(p11)
			st.set_uv(Vector2(u0, v1)); st.set_normal(Vector3(0, 0, -1)); st.add_vertex(p01)
	var cape_mesh: ArrayMesh = st.commit()
	var cape := MeshInstance3D.new()
	cape.name = "FlowingCape3D"
	cape.mesh = cape_mesh
	if _cape_shader != null:
		var sm := ShaderMaterial.new()
		sm.shader = _cape_shader
		sm.set_shader_parameter("cloth_color", outer_col)
		sm.set_shader_parameter("trim_color", inner_col)
		sm.set_shader_parameter("wind_strength", 0.036)
		sm.set_shader_parameter("wind_speed", 1.8)
		var wnrm: Texture2D = Vault.load_pbr_tex("wool_fabric", "normal")
		var wrgh: Texture2D = Vault.load_pbr_tex("wool_fabric", "roughness")
		if wnrm != null and wrgh != null:
			sm.set_shader_parameter("fabric_normal", wnrm)
			sm.set_shader_parameter("fabric_rough", wrgh)
			sm.set_shader_parameter("use_fabric_maps", true)
		cape.material_override = sm
	cape.position = Vector3(0.0, 1.38, -0.02)
	add_child(cape)
	_cape_mesh_node = cape

func get_cape_max_back_extent() -> float:
	if _cape_mesh_node == null or not is_instance_valid(_cape_mesh_node) or _cape_mesh_node.mesh == null:
		return 0.0
	var aabb: AABB = _cape_mesh_node.mesh.get_aabb()
	return absf(aabb.position.z) + absf(_cape_mesh_node.position.z)

func set_cape_motion(speed_ratio: float) -> void:
	if _cape_mesh_node != null and is_instance_valid(_cape_mesh_node) and _cape_mesh_node.material_override is ShaderMaterial:
		var csm: ShaderMaterial = _cape_mesh_node.material_override as ShaderMaterial
		csm.set_shader_parameter("move_sway", clampf(speed_ratio, 0.0, 1.0))
		csm.set_shader_parameter("wind_strength", lerpf(0.045, 0.135, clampf(speed_ratio, 0.0, 1.0)))
		csm.set_shader_parameter("wind_speed", lerpf(1.7, 3.6, clampf(speed_ratio, 0.0, 1.0)))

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
	_combat_pose_active = active_combat
	_combat_pose_phase = phase
	_combat_pose_dir = attack_dir
	_combat_pose_t = clampf(norm_t, 0.0, 1.0)
	_combat_has_shield = has_shield
	if not _has_mixamo or _is_dead_anim:
		return
	if not active_combat:
		_last_attack_trigger_phase = -1
		if stance_mode == &"crossbow_aim":
			set_mixamo_layers(_lower_clip, ANIM_RANGED_AIM, 1.0)
		else:
			set_mixamo_layers(_lower_clip, ANIM_IDLE_COMBAT, 0.0)
		return
	# Drive genuine Mixamo upper-body mocap clips via AnimationNodeBlend2 bone mask!
	var upper_target: StringName = ANIM_IDLE_COMBAT
	var restart: bool = false
	match phase:
		1, 2: # CHAMBER / ACTIVE — map 4-directional tactical strikes to real Mixamo slash/chop/thrust clips!
			match attack_dir:
				0: upper_target = ANIM_SLASH_LEFT
				1: upper_target = ANIM_SLASH_RIGHT
				2: upper_target = ANIM_OVERHEAD
				3: upper_target = ANIM_THRUST
			if _last_attack_trigger_phase != phase or _last_attack_trigger_dir != attack_dir:
				restart = (phase == 1)
				_last_attack_trigger_phase = phase
				_last_attack_trigger_dir = attack_dir
		3: # RECOVERY
			upper_target = ANIM_IDLE_COMBAT
			_last_attack_trigger_phase = 3
		4, 5: # BLOCKING / BASHING
			upper_target = ANIM_BLOCK
			_last_attack_trigger_phase = phase
		6: # STAGGERED
			upper_target = ANIM_FLINCH
			restart = (_last_attack_trigger_phase != 6)
			_last_attack_trigger_phase = 6
		_:
			upper_target = ANIM_IDLE_COMBAT
			_last_attack_trigger_phase = 0
	set_mixamo_layers(_lower_clip, upper_target, 1.0, restart)

func update_locomotion_blend(speed_ratio: float) -> void:
	if _is_dead_anim:
		return
	var sr: float = clampf(speed_ratio, 0.0, 1.0)
	if _has_mixamo:
		resume_mixamo_tree()
		var lower_target: StringName
		if sr > 0.65:
			lower_target = ANIM_RUN_COMBAT if _combat_pose_active else ANIM_RUN
		elif sr > 0.06:
			lower_target = ANIM_WALK_COMBAT if _combat_pose_active else ANIM_WALK
		else:
			lower_target = ANIM_IDLE_COMBAT if _combat_pose_active else ANIM_IDLE_CALM
		var want_upper_w: float = 1.0 if (_combat_pose_active or stance_mode == &"crossbow_aim") else 0.0
		var want_upper_clip: StringName = ANIM_RANGED_AIM if (stance_mode == &"crossbow_aim" and not _combat_pose_active) else _upper_clip
		set_mixamo_layers(lower_target, want_upper_clip, want_upper_w)
		return
	if sr > 0.06:
		play_anim(&"Run-loop" if sr > 0.68 else &"Walk-loop")
	else:
		play_anim(&"Idle-loop")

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
	## Pulls wide sculpted bind-pose arms naturally down/inward into 4 grounded medieval court stances
	## without altering any character .glb skin or mesh (keeps wrist_span_x / shoulder_width <= 1.20!).
	if skeleton == null:
		return
	var ua_l: Vector3 = Vector3(-0.06, -0.99, 0.08)
	var la_l: Vector3 = Vector3(-0.28, -0.84, 0.46)
	var ua_r: Vector3 = Vector3(0.06, -0.99, 0.08)
	var la_r: Vector3 = Vector3(0.28, -0.84, 0.46)
	match stance_idx % 4:
		0: # At ease — relaxed noble stance, hands gently near thighs/hips
			ua_l = Vector3(-0.08, -0.99, 0.08); la_l = Vector3(-0.26, -0.88, 0.38)
			ua_r = Vector3(0.08, -0.99, 0.08);  la_r = Vector3(0.26, -0.88, 0.38)
		1: # Hand on belt / sword pommel — asymmetric martial poise
			ua_l = Vector3(-0.06, -0.98, 0.14); la_l = Vector3(-0.42, -0.74, 0.52)
			ua_r = Vector3(0.08, -0.99, 0.08);  la_r = Vector3(0.28, -0.88, 0.36)
		2: # Hands clasped in front — formal councilor posture
			ua_l = Vector3(-0.08, -0.98, 0.18); la_l = Vector3(-0.50, -0.64, 0.58)
			ua_r = Vector3(0.08, -0.98, 0.18);  la_r = Vector3(0.50, -0.64, 0.58)
		3: # Warden poise — composed straight arms, subtle forward readiness
			ua_l = Vector3(-0.07, -0.99, 0.12); la_l = Vector3(-0.30, -0.85, 0.42)
			ua_r = Vector3(0.06, -0.98, 0.16);  la_r = Vector3(0.40, -0.76, 0.52)
	_aim_bone_direction("upper_arm.L", "lower_arm.L", ua_l)
	_aim_bone_direction("lower_arm.L", "hand.L", la_l)
	_aim_bone_direction("upper_arm.R", "lower_arm.R", ua_r)
	_aim_bone_direction("lower_arm.R", "hand.R", la_r)
	skeleton.force_update_all_bone_transforms()

func _aim_bone_direction(bname: String, child_name: String, desired_dir: Vector3) -> void:
	# Used ONLY for 20-bone non-combat Keep courtiers without Mixamo skeleton
	if skeleton == null or not _rest_pose_cache.has(bname) or not _rest_pose_cache.has(child_name):
		return
	var b_info: Dictionary = _rest_pose_cache[bname] as Dictionary
	var c_info: Dictionary = _rest_pose_cache[child_name] as Dictionary
	var b_idx: int = int(b_info["idx"])
	var b_rest: Transform3D = b_info["global_rest"] as Transform3D
	var c_rest: Transform3D = c_info["global_rest"] as Transform3D
	var rest_dir: Vector3 = (c_rest.origin - b_rest.origin).normalized()
	if rest_dir.length_squared() < 0.001:
		return
	var world_delta := Quaternion(rest_dir, desired_dir.normalized())
	var rest_q: Quaternion = b_rest.basis.get_rotation_quaternion()
	var target_global_q: Quaternion = world_delta * rest_q
	var parent_idx: int = skeleton.get_bone_parent(b_idx)
	var parent_global_q: Quaternion = Quaternion.IDENTITY
	if parent_idx >= 0:
		skeleton.force_update_bone_child_transform(parent_idx)
		parent_global_q = skeleton.get_bone_global_pose(parent_idx).basis.get_rotation_quaternion()
	var local_q: Quaternion = (parent_global_q.inverse() * target_global_q).normalized()
	skeleton.set_bone_pose_rotation(b_idx, local_q)
	skeleton.force_update_bone_child_transform(b_idx)

func _apply_courtier_stance(t: float) -> void:
	# Strictly for 20-bone civilian Keep courtiers (Aliya, Korvin, Alistair) that do not use the 28-bone combat rig
	if _has_mixamo or skeleton == null or stance_mode == &"none":
		return
	var breath: float = sin(t * 1.65) * 0.025
	if _rest_pose_cache.has("chest"):
		var ch_idx: int = int((_rest_pose_cache["chest"] as Dictionary)["idx"])
		var ch_rest_q: Quaternion = skeleton.get_bone_rest(ch_idx).basis.get_rotation_quaternion()
		skeleton.set_bone_pose_rotation(ch_idx, ch_rest_q * Quaternion.from_euler(Vector3(breath, 0.0, 0.0)))
	if stance_mode == &"aliya_regal":
		_aim_bone_direction("upper_arm.R", "lower_arm.R", Vector3(-0.08, -0.99, 0.08))
		_aim_bone_direction("lower_arm.R", "hand.R", Vector3(0.22, -0.84, 0.48))
		_aim_bone_direction("upper_arm.L", "lower_arm.L", Vector3(0.08, -0.99, 0.08))
		_aim_bone_direction("lower_arm.L", "hand.L", Vector3(-0.22, -0.84, 0.48))
	elif stance_mode == &"councilor_formal":
		_aim_bone_direction("upper_arm.R", "lower_arm.R", Vector3(-0.12, -0.98, 0.14))
		_aim_bone_direction("lower_arm.R", "hand.R", Vector3(0.28, -0.74, 0.60))
		_aim_bone_direction("upper_arm.L", "lower_arm.L", Vector3(0.12, -0.98, 0.14))
		_aim_bone_direction("lower_arm.L", "hand.L", Vector3(-0.28, -0.74, 0.60))
	skeleton.force_update_all_bone_transforms()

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
	if _cape_shader == null:
		_cape_shader = load("res://shaders/cape_cloth.gdshader") as Shader
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		if mi.mesh != null:
			var is_cloth_mesh: bool = false
			var total_v: int = 0
			for s_i: int in range(mi.mesh.get_surface_count()):
				var smat: Material = mi.get_active_material(s_i)
				var mname: String = smat.resource_name.to_lower() if smat != null else ""
				if mname.contains("cloth") or mname.contains("banner") or mi.name.to_lower().contains("cloth") or mi.name.to_lower().contains("banner"):
					is_cloth_mesh = true
				var arrs: Array = mi.mesh.surface_get_arrays(s_i)
				if arrs.size() > Mesh.ARRAY_VERTEX and arrs[Mesh.ARRAY_VERTEX] is PackedVector3Array:
					total_v += (arrs[Mesh.ARRAY_VERTEX] as PackedVector3Array).size()
			if is_cloth_mesh and _cape_shader != null:
				var sm := ShaderMaterial.new()
				sm.shader = _cape_shader
				sm.set_shader_parameter("cloth_color", Color(0.10, 0.10, 0.12))
				sm.set_shader_parameter("trim_color", Color(0.56, 0.14, 0.14))
				sm.set_shader_parameter("wind_strength", 0.095)
				sm.set_shader_parameter("wind_speed", 3.1)
				sm.set_shader_parameter("move_sway", 0.38)
				if total_v < 48:
					# Replace low-vertex rigid slab banner with a richly subdivided 8x12 (117-vert) wind-rippled cloth mesh!
					var aabb: AABB = mi.mesh.get_aabb()
					var pm := PlaneMesh.new()
					pm.size = Vector2(maxf(0.42, maxf(aabb.size.x, aabb.size.z)), maxf(0.78, aabb.size.y))
					pm.subdivide_width = 8
					pm.subdivide_depth = 12
					var cloth_sub := MeshInstance3D.new()
					cloth_sub.name = "WarStandardCloth3D"
					cloth_sub.mesh = pm
					cloth_sub.material_override = sm
					cloth_sub.position = aabb.get_center()
					cloth_sub.rotation_degrees = Vector3(90.0, 0.0, 0.0)
					mi.mesh = null
					mi.add_child(cloth_sub)
					return
				else:
					for s_i2: int in range(mi.mesh.get_surface_count()):
						mi.set_surface_override_material(s_i2, sm)
	for c: Node in node.get_children():
		_apply_war_standard_cloth_shader(c)

static func apply_matte_weapon_materials(node: Node) -> void:
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		if mi.mesh != null:
			for s_i: int in range(mi.mesh.get_surface_count()):
				var smat: Material = mi.get_active_material(s_i)
				if smat is BaseMaterial3D:
					var bm: BaseMaterial3D = smat.duplicate() as BaseMaterial3D
					var mname: String = bm.resource_name.to_lower()
					bm.albedo_color = Color(
						minf(bm.albedo_color.r, 0.42),
						minf(bm.albedo_color.g, 0.40),
						minf(bm.albedo_color.b, 0.38),
						1.0
					)
					if mname.contains("wood") or mname.contains("leather"):
						bm.albedo_color = Color(0.13, 0.125, 0.12)
						bm.metallic = 0.24
						bm.roughness = 0.72
					else:
						bm.albedo_color = Color(0.74, 0.77, 0.81, 1.0)
						bm.metallic = 0.80
						bm.roughness = 0.28
						bm.metallic_specular = 0.65
					bm.emission_enabled = false
					mi.set_surface_override_material(s_i, bm)
	for c: Node in node.get_children():
		apply_matte_weapon_materials(c)

func play_anim(anim_name: StringName, force_restart: bool = false) -> void:
	if _is_dead_anim:
		return
	if _has_mixamo:
		resume_mixamo_tree()
		match anim_name:
			ANIM_IDLE, &"Idle-loop", &"Idle":
				set_mixamo_layers(ANIM_IDLE_COMBAT, ANIM_IDLE_COMBAT, 0.0)
			ANIM_IDLE_CALM:
				set_mixamo_layers(ANIM_IDLE_CALM, ANIM_IDLE_CALM, 0.0)
			ANIM_WALK, ANIM_WALK_COMBAT, &"Walk-loop", &"Walk":
				var w_upper: float = 1.0 if stance_mode == &"crossbow_aim" else 0.0
				var u_clip: StringName = ANIM_RANGED_AIM if stance_mode == &"crossbow_aim" else ANIM_IDLE_COMBAT
				set_mixamo_layers(ANIM_WALK_COMBAT, u_clip, w_upper)
			ANIM_RUN, ANIM_RUN_COMBAT, &"Run-loop", &"Run":
				var r_upper: float = 1.0 if stance_mode == &"crossbow_aim" else 0.0
				var ru_clip: StringName = ANIM_RANGED_AIM if stance_mode == &"crossbow_aim" else ANIM_IDLE_COMBAT
				set_mixamo_layers(ANIM_RUN_COMBAT, ru_clip, r_upper)
			ANIM_BLOCK, &"Block_Shieldwall":
				set_mixamo_layers(ANIM_IDLE_COMBAT, ANIM_BLOCK, 1.0)
			ANIM_ATTACK, ANIM_SLASH_LEFT, ANIM_SLASH_RIGHT, ANIM_OVERHEAD, ANIM_THRUST, &"Attack_Slash":
				var atk_clip: StringName = anim_name if anim_player.has_animation(anim_name) else ANIM_SLASH_LEFT
				set_mixamo_layers(ANIM_IDLE_COMBAT, atk_clip, 1.0, force_restart)
			ANIM_FLINCH, &"Hit_Flinch":
				set_mixamo_layers(_lower_clip, ANIM_FLINCH, 1.0, force_restart)
			ANIM_RANGED_AIM:
				set_mixamo_layers(ANIM_RANGED_AIM, ANIM_RANGED_AIM, 1.0)
			ANIM_BATTLECRY:
				set_mixamo_layers(ANIM_IDLE_COMBAT, ANIM_BATTLECRY, 1.0, force_restart)
			_:
				if anim_player.has_animation(anim_name):
					set_mixamo_layers(anim_name, anim_name, 0.0)
		_current_anim = anim_name
		return
	if anim_player == null:
		return
	var target: String = String(anim_name)
	if not anim_player.has_animation(target):
		var alt: String = target.replace("-loop", "")
		if anim_player.has_animation(alt):
			target = alt
		else:
			return
	if not force_restart and _current_anim == StringName(target) and anim_player.is_playing():
		return
	var anim: Animation = anim_player.get_animation(target)
	if anim != null and (target.ends_with("-loop") or target == "Idle" or target == "Walk" or target == "Run"):
		anim.loop_mode = Animation.LOOP_LINEAR
	anim_player.play(target, 0.0)
	_current_anim = StringName(target)

func apply_spring_recoil(impulse: Vector3) -> void:
	_recoil_vel += impulse

func trigger_hit_flash() -> void:
	_flash_timer = 0.12
	for mi: MeshInstance3D in _mesh_instances:
		if is_instance_valid(mi) and mi.material_override is ShaderMaterial:
			mi.set_instance_shader_parameter(&"flash_amount", 1.0)

func get_right_hand_to_weapon_world_dist() -> float:
	if skeleton == null or right_weapon_mount == null:
		return 999.0
	var h_idx: int = skeleton.find_bone("hand.R")
	if h_idx < 0:
		return 999.0
	skeleton.force_update_all_bone_transforms()
	if right_socket != null:
		right_socket.on_skeleton_update()
	var hand_w: Vector3 = skeleton.global_transform * skeleton.get_bone_global_pose(h_idx).origin
	return hand_w.distance_to(right_weapon_mount.global_position)

func get_left_hand_to_shield_world_dist() -> float:
	if skeleton == null or left_weapon_mount == null:
		return 999.0
	var h_idx: int = skeleton.find_bone("hand.L")
	if h_idx < 0:
		return 999.0
	skeleton.force_update_all_bone_transforms()
	if left_socket != null:
		left_socket.on_skeleton_update()
	var hand_w: Vector3 = skeleton.global_transform * skeleton.get_bone_global_pose(h_idx).origin
	return hand_w.distance_to(left_weapon_mount.global_position)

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
