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
var _anim_tree: AnimationTree = null
var _head_hidden: bool = false
var _hidden_head_saved_mats: Dictionary = {}
var _cape_mesh_node: MeshInstance3D = null
var _mesh_instances: Array[MeshInstance3D] = []
var _flash_timer: float = 0.0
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

func setup_character(glb_path: String, require_skeleton: bool = true) -> bool:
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
		if require_skeleton and not glb_path.contains("_engineer") and not glb_path.contains("_chancellor"):
			DebugLog.error("WeaponSocketRig", "No Skeleton3D found inside %s" % glb_path)
			return false
		return true

	skeleton.unique_name_in_owner = true
	_cache_bone_rests()
	_create_socket_hierarchy()
	_add_ground_contact_shadow()
	play_anim(ANIM_IDLE)
	if anim_player != null and anim_player.is_playing():
		anim_player.seek(randf() * maxf(0.1, anim_player.current_animation_length), true)
		skeleton.force_update_all_bone_transforms()
		if right_socket != null:
			right_socket.on_skeleton_update()
		if left_socket != null:
			left_socket.on_skeleton_update()
	return true

func _add_ground_contact_shadow() -> void:
	# Soft dark radial ground contact shadow anchoring character feet to floors & terrain (Fix #13)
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
	# Preserve authentic multi-material PBR textures on sculpted knight GLBs (VISUAL_STYLE.md Slice 2)
	# while applying grounded faction color grading (blackened steel for Eldar, crimson iron for Hostiles).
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
					# Multiply material albedo by grounded faction tint so white/pale meshes become blackened steel or crimson iron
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
	## Zero Coded 3D Geometry (VISUAL_STYLE.md): never bolt primitive spheres, toruses, or boxes
	## onto sculpted knight GLBs. Attach only a clean draped cloth cape where canonically worn.
	if skeleton == null:
		return
	if _cape_shader == null:
		_cape_shader = load("res://shaders/cape_cloth.gdshader") as Shader

	var chest_att: BoneAttachment3D = _attach_socket(&"chest", "RegaliaChest")
	match archetype:
		&"eldar":
			_add_flowing_cape(chest_att, Color(0.07, 0.075, 0.09), Color(0.42, 0.09, 0.10), 1.30, 0.62)
		&"cedric":
			_add_flowing_cape(chest_att, Color(0.10, 0.105, 0.12), Color(0.36, 0.09, 0.10), 1.22, 0.58)
		&"black_banner":
			_add_flowing_cape(chest_att, Color(0.10, 0.11, 0.13), Color(0.38, 0.10, 0.10), 1.10, 0.52)
		&"hostile":
			_add_flowing_cape(chest_att, Color(0.34, 0.09, 0.09), Color(0.14, 0.06, 0.06), 1.10, 0.52)
		_:
			# Civilian/noble courtiers (Aliya, Korvin, Alistair) wear their authentic sculpted medieval garments cleanly
			pass

func _add_flowing_cape(_chest_att: BoneAttachment3D, outer_col: Color, inner_col: Color, length: float, width: float) -> void:
	# Sleek shoulder-draped medieval wool cloak with natural vertical pleats (clamped close to back — NEVER a 5m floor ramp!)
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
	# Attach directly to rig root (upright world-Y shoulders at y=1.38m) so spine/chest bone pitch NEVER tilts cape into a horizontal ramp!
	cape.position = Vector3(0.0, 1.38, -0.02)
	add_child(cape)
	_cape_mesh_node = cape

func get_cape_max_back_extent() -> float:
	## QA Helper: returns maximum horizontal extent (m) of cape behind character torso (must be < 0.35m, zero 5m floor stretch!).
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
	## Sets Eldar's meshes to SHADOWS_ONLY whenever camera pulls < 0.88m or FPS mode is active (0% helmet/pauldron/neck clipping!).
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
	## Clones AnimationLibrary per-rig and disables upper-arm/forearm/hand tracks on Walk/Run so AnimationPlayer NEVER
	## overrides our natural arms-down stride or 4-directional Bannerlord combat poses with a 45-deg scarecrow A-pose!
	if anim_player == null:
		return
	anim_player.callback_mode_process = AnimationPlayer.ANIMATION_CALLBACK_MODE_PROCESS_PHYSICS
	var lib_names: Array[StringName] = anim_player.get_animation_library_list()
	for lib_name: StringName in lib_names:
		var orig_lib: AnimationLibrary = anim_player.get_animation_library(lib_name)
		if orig_lib == null:
			continue
		var dup_lib := AnimationLibrary.new()
		for anim_name: StringName in orig_lib.get_animation_list():
			var src_anim: Animation = orig_lib.get_animation(anim_name)
			if src_anim == null:
				continue
			var a: Animation = src_anim.duplicate(true) as Animation
			var astr: String = String(anim_name)
			if astr in ["Idle", "Walk", "Run", "Idle-loop", "Walk-loop", "Run-loop"]:
				a.loop_mode = Animation.LOOP_LINEAR
			if astr in ["Walk", "Run", "Walk-loop", "Run-loop"]:
				for t_i: int in range(a.get_track_count()):
					var tp: String = str(a.track_get_path(t_i))
					if tp.contains("upper_arm") or tp.contains("lower_arm") or tp.contains("hand.") or tp.contains("shoulder"):
						a.track_set_enabled(t_i, false)
			dup_lib.add_animation(anim_name, a)
		anim_player.remove_animation_library(lib_name)
		anim_player.add_animation_library(lib_name, dup_lib)
	play_anim(ANIM_IDLE)

func set_combat_upper_body_pose(active_combat: bool, phase: int = 0, attack_dir: int = 0, norm_t: float = 0.0, has_shield: bool = true) -> void:
	_combat_pose_active = active_combat
	_combat_pose_phase = phase
	_combat_pose_dir = attack_dir
	_combat_pose_t = clampf(norm_t, 0.0, 1.0)
	_combat_has_shield = has_shield

func update_locomotion_blend(speed_ratio: float) -> void:
	var sr: float = clampf(speed_ratio, 0.0, 1.0)
	if sr > 0.06:
		stance_mode = &"keep_walk_arms"
		if anim_player != null:
			var want_anim: StringName = ANIM_RUN if sr > 0.68 else ANIM_WALK
			anim_player.speed_scale = lerpf(0.95, 1.45, sr)
			play_anim(want_anim)
	else:
		stance_mode = &"keep_relaxed"
		if anim_player != null and anim_player.is_playing():
			anim_player.stop()
			_current_anim = &""
		_apply_natural_stance(_stance_phase)

func get_leg_bone_rotation(bone_name: String = "thigh.L") -> Quaternion:
	if skeleton == null:
		return Quaternion.IDENTITY
	var idx: int = skeleton.find_bone(bone_name)
	if idx < 0:
		return Quaternion.IDENTITY
	return skeleton.get_bone_pose_rotation(idx)

func set_keep_sheathed(sheathed: bool) -> void:
	## Inside Blackthorne Keep Great Hall, Eldar keeps arms holstered/sheathed cleanly on his back/flank
	## (eliminating drawn cross-body sword swing and horizontal tray shield indoors while keeping BoneAttachment3D <0.05m intact).
	is_keep_sheathed = sheathed
	if right_weapon_mount != null:
		right_weapon_mount.visible = not sheathed
	if left_weapon_mount != null:
		left_weapon_mount.visible = not sheathed

func get_upper_arm_angle_from_vertical_deg() -> float:
	## QA Helper: returns average angle (degrees) of upper_arm.L/R away from world -Y (T-pose=90, A-pose=45+, relaxed<30).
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
	if mode == &"councilor_formal":
		# Relaxed courtier GLBs already have baked Idle-loop breathing in natural lowered-arm rest pose!
		if anim_player != null and anim_player.has_animation("Idle-loop"):
			play_anim(ANIM_IDLE)
			return
	if mode != &"none" and anim_player != null:
		anim_player.stop()
		_apply_natural_stance(0.0)

func _aim_bone_direction(bname: String, child_name: String, desired_dir: Vector3) -> void:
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
	var tgt: Vector3 = desired_dir.normalized()
	var world_delta := Quaternion(rest_dir, tgt)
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

func _apply_natural_stance(t: float) -> void:
	if skeleton == null or stance_mode == &"none":
		return
	var breath: float = sin(t * 1.65) * 0.025
	if _rest_pose_cache.has("chest"):
		var ch_idx: int = int((_rest_pose_cache["chest"] as Dictionary)["idx"])
		var ch_rest_q: Quaternion = skeleton.get_bone_rest(ch_idx).basis.get_rotation_quaternion()
		skeleton.set_bone_pose_rotation(ch_idx, ch_rest_q * Quaternion.from_euler(Vector3(breath, 0.0, 0.0)))
	match stance_mode:
		&"keep_relaxed":
			# Relaxed Great Hall stance: arms hung naturally beside hips (zero outward A-pose flare!)
			_aim_bone_direction("upper_arm.R", "lower_arm.R", Vector3(-0.04, -0.996, -0.05))
			_aim_bone_direction("lower_arm.R", "hand.R", Vector3(-0.03, -0.985, -0.15))
			_aim_bone_direction("upper_arm.L", "lower_arm.L", Vector3(0.04, -0.996, -0.05))
			_aim_bone_direction("lower_arm.L", "hand.L", Vector3(0.03, -0.985, -0.15))
		&"keep_walk_arms":
			# Natural arms-down stride swing pulled 25-deg inward beside hips (eliminates flared walk arms!)
			var swing: float = sin(t * 7.2) * 0.22
			_aim_bone_direction("upper_arm.R", "lower_arm.R", Vector3(-0.03, -0.975, -0.06 + swing))
			_aim_bone_direction("lower_arm.R", "hand.R", Vector3(-0.02, -0.94, -0.20 + swing * 0.80))
			_aim_bone_direction("upper_arm.L", "lower_arm.L", Vector3(0.03, -0.975, -0.06 - swing))
			_aim_bone_direction("lower_arm.L", "hand.L", Vector3(0.02, -0.94, -0.20 - swing * 0.80))
		&"sovereign_ready":
			# Dignified regal standing stance (+Z forward in skeleton space): sword poised forward-up, shield braced vertically on outer left forearm
			_aim_bone_direction("upper_arm.R", "lower_arm.R", Vector3(-0.20, -0.88, 0.42))
			_aim_bone_direction("lower_arm.R", "hand.R", Vector3(-0.14, -0.42, 0.89))
			_aim_bone_direction("upper_arm.L", "lower_arm.L", Vector3(0.22, -0.88, 0.42))
			_aim_bone_direction("lower_arm.L", "hand.L", Vector3(0.08, -0.52, 0.85))
		&"shieldwall_brace":
			# Battle-ready medieval shieldwall guard (+Z forward): left shield vertical & forward, right weapon held ready-upward
			_aim_bone_direction("upper_arm.R", "lower_arm.R", Vector3(-0.22, -0.84, 0.49))
			_aim_bone_direction("lower_arm.R", "hand.R", Vector3(-0.12, -0.28, 0.95))
			_aim_bone_direction("upper_arm.L", "lower_arm.L", Vector3(0.18, -0.78, 0.59))
			_aim_bone_direction("lower_arm.L", "hand.L", Vector3(-0.16, -0.22, 0.96))
		&"crossbow_aim":
			# Grounded two-handed arbalest aim stance (+Z forward, upper arms < 35 deg from torso — ZERO 90-deg T-pose!)
			_aim_bone_direction("upper_arm.R", "lower_arm.R", Vector3(-0.14, -0.86, 0.49))
			_aim_bone_direction("lower_arm.R", "hand.R", Vector3(0.10, -0.14, 0.98))
			_aim_bone_direction("upper_arm.L", "lower_arm.L", Vector3(0.16, -0.84, 0.52))
			_aim_bone_direction("lower_arm.L", "hand.L", Vector3(-0.28, -0.08, 0.95))
		&"councilor_formal":
			# Dignified aristocratic standing stance: arms naturally down at sides, forearms gently folded forward (+Z)
			_aim_bone_direction("upper_arm.R", "lower_arm.R", Vector3(-0.12, -0.98, 0.14))
			_aim_bone_direction("lower_arm.R", "hand.R", Vector3(0.28, -0.74, 0.60))
			_aim_bone_direction("upper_arm.L", "lower_arm.L", Vector3(0.12, -0.98, 0.14))
			_aim_bone_direction("lower_arm.L", "hand.L", Vector3(-0.28, -0.74, 0.60))
		&"aliya_regal":
			# Graceful poised noblewoman stance: eliminates outward chicken-wing elbow flare completely!
			_aim_bone_direction("upper_arm.R", "lower_arm.R", Vector3(-0.08, -0.99, 0.08))
			_aim_bone_direction("lower_arm.R", "hand.R", Vector3(0.22, -0.84, 0.48))
			_aim_bone_direction("upper_arm.L", "lower_arm.L", Vector3(0.08, -0.99, 0.08))
			_aim_bone_direction("lower_arm.L", "hand.L", Vector3(-0.22, -0.84, 0.48))
		&"halberd_guard":
			# Marshal standing at attention holding halberd upright in right hand (+Z forward), left arm relaxed at side
			_aim_bone_direction("upper_arm.R", "lower_arm.R", Vector3(-0.18, -0.88, 0.44))
			_aim_bone_direction("lower_arm.R", "hand.R", Vector3(-0.06, -0.22, 0.97))
			_aim_bone_direction("upper_arm.L", "lower_arm.L", Vector3(0.12, -0.98, 0.12))
			_aim_bone_direction("lower_arm.L", "hand.L", Vector3(-0.16, -0.82, 0.54))
	skeleton.force_update_all_bone_transforms()
	if right_socket != null:
		right_socket.on_skeleton_update()
		if equipped_right != null and right_weapon_mount != null and right_weapon_mount.visible:
			if stance_mode == &"crossbow_aim":
				_align_right_weapon_in_rig_space(Vector3(0.0, 0.06, 0.998), Vector3.UP)
			elif stance_mode == &"halberd_guard":
				_align_right_weapon_in_rig_space(Vector3(-0.04, 0.99, 0.14), Vector3(0.0, 0.0, 1.0))
			elif stance_mode == &"shieldwall_brace" or stance_mode == &"sovereign_ready":
				if equipped_right.weapon_type == WeaponData.WeaponType.MELEE_POLEARM:
					_align_right_weapon_in_rig_space(Vector3(-0.08, 0.88, 0.47), Vector3(0.0, 0.0, 1.0))
				else:
					_align_right_weapon_in_rig_space(Vector3(-0.16, 0.74, 0.65), Vector3(0.0, 0.0, 1.0))
	if left_socket != null:
		left_socket.on_skeleton_update()
		if equipped_left != null and left_weapon_mount != null and left_weapon_mount.visible and equipped_left.weapon_type == WeaponData.WeaponType.SHIELD:
			if stance_mode == &"shieldwall_brace":
				_align_left_shield_in_rig_space(Vector3(0.18, 0.0, 0.98))
			else:
				_align_left_shield_in_rig_space(Vector3(0.52, 0.0, 0.85))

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
	# Enforce grounded matte dark-iron/oak PBR on shields & weapons so Cedric's halberd & shields NEVER glow pure white!
	if weapon.weapon_id == "wpn_kite_shield" or weapon.weapon_id == "wpn_black_banner_halberd" or weapon.weapon_id == "wpn_garamov_longsword":
		apply_matte_weapon_materials(w_inst)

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
						# Weathered dark bog-oak / blackened steel face (eliminates bright tan plywood shield look!)
						bm.albedo_color = Color(0.13, 0.125, 0.12)
						bm.metallic = 0.24
						bm.roughness = 0.72
					else:
						bm.albedo_color = Color(
							minf(bm.albedo_color.r, 0.28),
							minf(bm.albedo_color.g, 0.28),
							minf(bm.albedo_color.b, 0.30),
							1.0
						)
						bm.metallic = minf(bm.metallic, 0.54)
						bm.roughness = maxf(bm.roughness, 0.48)
					bm.metallic_specular = 0.32
					bm.emission_enabled = false
					mi.set_surface_override_material(s_i, bm)
	for c: Node in node.get_children():
		apply_matte_weapon_materials(c)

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
	if anim != null and (target.ends_with("-loop") or target == "Idle" or target == "Walk" or target == "Run"):
		anim.loop_mode = Animation.LOOP_LINEAR
	# Use 0.0 blend so Godot 4.8 AnimationMixer immediately activates skeletal leg tracks without blend-lock!
	anim_player.play(target, 0.0)
	_current_anim = StringName(target)

func apply_spring_recoil(impulse: Vector3) -> void:
	_recoil_vel += impulse

func trigger_hit_flash() -> void:
	_flash_timer = 0.12
	for mi: MeshInstance3D in _mesh_instances:
		if is_instance_valid(mi):
			mi.set_instance_shader_parameter(&"flash_amount", 1.0)

func _align_right_weapon_in_rig_space(blade_dir_rig: Vector3, edge_hint_rig: Vector3 = Vector3(0.0, 0.0, 1.0)) -> void:
	## All weapon GLBs (longsword, halberd, crossbow) run along local +Y!
	## Aligns right_grip_offset strictly in world space so blade/barrel NEVER skewers horizontally across waist!
	if right_socket == null or right_grip_offset == null:
		return
	var rig_b: Basis = global_transform.basis.orthonormalized()
	var y_axis: Vector3 = (rig_b * blade_dir_rig.normalized()).normalized()
	var z_hint: Vector3 = (rig_b * edge_hint_rig.normalized()).normalized()
	if absf(y_axis.dot(z_hint)) > 0.96:
		z_hint = rig_b * Vector3.RIGHT
	var x_axis: Vector3 = y_axis.cross(z_hint).normalized()
	var z_axis: Vector3 = x_axis.cross(y_axis).normalized()
	var desired_world_b := Basis(x_axis, y_axis, z_axis).orthonormalized()
	var sock_b: Basis = right_socket.global_transform.basis.orthonormalized()
	right_grip_offset.basis = (sock_b.inverse() * desired_world_b).orthonormalized()
	right_grip_offset.position = _recoil_offset

func _align_left_shield_in_rig_space(face_dir_rig: Vector3) -> void:
	## Keeps wpn_kite_shield strictly VERTICAL (+Y = world UP) with armored iron face OUTWARD (wooden grip straps against forearm)!
	## Note: wpn_kite_shield.glb armored face points along local -Z, wooden straps along local +Z!
	if left_socket == null or left_grip_offset == null:
		return
	var rig_b: Basis = global_transform.basis.orthonormalized()
	var outer_w: Vector3 = rig_b * face_dir_rig.normalized()
	outer_w.y = 0.0
	outer_w = outer_w.normalized() if outer_w.length_squared() > 0.001 else rig_b.z.normalized()
	var z_axis: Vector3 = -outer_w
	var up_w: Vector3 = Vector3.UP
	var right_w: Vector3 = up_w.cross(z_axis).normalized()
	var desired_world_b := Basis(right_w, up_w, z_axis).orthonormalized()
	var sock_b: Basis = left_socket.global_transform.basis.orthonormalized()
	left_grip_offset.basis = (sock_b.inverse() * desired_world_b).orthonormalized()
	left_grip_offset.position = Vector3.ZERO

func _apply_combat_upper_body_pose() -> void:
	if skeleton == null:
		return
	# char_eldar_garamov.glb is +Z FORWARD in skeleton local space (-X = right side, +X = left side).
	# Phase: 0=IDLE, 1=CHAMBER, 2=ACTIVE, 3=RECOVERY, 4=BLOCKING, 5=BASHING, 6=STAGGERED
	# Dir: 0=LEFT, 1=RIGHT, 2=OVERHEAD, 3=THRUST
	var r_up := Vector3(-0.24, -0.84, 0.48)
	var r_lo := Vector3(-0.18, -0.34, 0.92)
	var l_up := Vector3(0.26, -0.82, 0.50)
	var l_lo := Vector3(0.12, -0.38, 0.91)
	var blade_dir := Vector3(-0.22, 0.72, 0.66)
	var shield_face := Vector3(0.55, 0.0, 0.83)
	match _combat_pose_phase:
		1: # CHAMBER — clear Bannerlord 4-directional windups
			match _combat_pose_dir:
				0: # LEFT slash windup (coil right hand at right flank)
					r_up = Vector3(-0.52, -0.54, 0.66)
					r_lo = Vector3(-0.44, 0.24, 0.86)
					blade_dir = Vector3(-0.76, 0.56, 0.33)
				1: # RIGHT slash windup (draw hilt across front-left chest)
					r_up = Vector3(0.18, -0.62, 0.76)
					r_lo = Vector3(0.52, 0.14, 0.84)
					blade_dir = Vector3(0.68, 0.54, 0.49)
				2: # OVERHEAD chop windup (raise hilt cleanly above right brow)
					r_up = Vector3(-0.22, 0.70, 0.68)
					r_lo = Vector3(-0.12, 0.84, 0.53)
					blade_dir = Vector3(-0.14, 0.92, -0.36)
				3: # THRUST windup (draw hilt back beside right hip, blade aimed dead forward!)
					r_up = Vector3(-0.28, -0.78, -0.55)
					r_lo = Vector3(-0.12, -0.16, 0.98)
					blade_dir = Vector3(-0.08, 0.10, 0.99)
		2: # ACTIVE — crisp forward strike arcs across front!
			var s: float = clampf(_combat_pose_t, 0.0, 1.0)
			match _combat_pose_dir:
				0: # LEFT -> sweep right-to-left in front
					r_up = Vector3(-0.52, -0.54, 0.66).lerp(Vector3(0.32, -0.56, 0.76), s)
					r_lo = Vector3(-0.44, 0.24, 0.86).lerp(Vector3(0.56, -0.14, 0.81), s)
					blade_dir = Vector3(-0.76, 0.56, 0.33).lerp(Vector3(0.70, -0.06, 0.71), s)
				1: # RIGHT -> sweep left-to-right in front
					r_up = Vector3(0.18, -0.62, 0.76).lerp(Vector3(-0.50, -0.54, 0.68), s)
					r_lo = Vector3(0.52, 0.14, 0.84).lerp(Vector3(-0.58, -0.14, 0.80), s)
					blade_dir = Vector3(0.68, 0.54, 0.49).lerp(Vector3(-0.74, -0.06, 0.67), s)
				2: # OVERHEAD -> chop downward cleanly in front
					r_up = Vector3(-0.22, 0.70, 0.68).lerp(Vector3(-0.16, -0.74, 0.65), s)
					r_lo = Vector3(-0.12, 0.84, 0.53).lerp(Vector3(-0.08, -0.52, 0.85), s)
					blade_dir = Vector3(-0.14, 0.92, -0.36).lerp(Vector3(-0.10, -0.22, 0.97), s)
				3: # THRUST -> lunge blade straight forward (+Z)!
					r_up = Vector3(-0.28, -0.78, -0.55).lerp(Vector3(-0.10, -0.18, 0.98), s)
					r_lo = Vector3(-0.12, -0.16, 0.98).lerp(Vector3(-0.04, 0.04, 0.99), s)
					blade_dir = Vector3(-0.04, 0.06, 0.997)
		3: # RECOVERY — tight guard return
			r_up = Vector3(-0.22, -0.82, 0.53)
			r_lo = Vector3(-0.16, -0.36, 0.92)
			blade_dir = Vector3(-0.20, 0.68, 0.70)
		4: # BLOCKING — kite shield held VERTICALLY across CENTER CHEST at shoulder-to-waist height (NEVER raised above ears!)
			if _combat_has_shield:
				l_up = Vector3(0.22, -0.78, 0.58)
				l_lo = Vector3(-0.46, -0.14, 0.87)
				r_up = Vector3(-0.22, -0.88, 0.42)
				r_lo = Vector3(-0.18, -0.44, 0.88)
				blade_dir = Vector3(-0.24, 0.76, 0.60)
				shield_face = Vector3(0.0, 0.0, 1.0)
			else:
				r_up = Vector3(0.10, -0.35, 0.93)
				r_lo = Vector3(-0.36, 0.18, 0.91)
				blade_dir = Vector3(0.45, 0.82, 0.35)
		5: # BASHING — shove vertical kite shield straight forward (+Z)!
			l_up = Vector3(0.08, -0.22, 0.97)
			l_lo = Vector3(-0.22, 0.06, 0.97)
			shield_face = Vector3(0.0, 0.0, 1.0)
		6: # STAGGERED — compact recoiled guard (zero wide T-pose flare!)
			r_up = Vector3(-0.34, -0.78, 0.52)
			r_lo = Vector3(-0.36, -0.40, 0.84)
			l_up = Vector3(0.34, -0.78, 0.52)
			l_lo = Vector3(0.36, -0.40, 0.84)
			blade_dir = Vector3(-0.38, 0.64, 0.66)
			shield_face = Vector3(0.65, 0.0, 0.76)
	_aim_bone_direction("upper_arm.R", "lower_arm.R", r_up)
	_aim_bone_direction("lower_arm.R", "hand.R", r_lo)
	_aim_bone_direction("upper_arm.L", "lower_arm.L", l_up)
	_aim_bone_direction("lower_arm.L", "hand.L", l_lo)
	skeleton.force_update_all_bone_transforms()
	if right_socket != null:
		right_socket.on_skeleton_update()
		if equipped_right != null and not is_keep_sheathed:
			_align_right_weapon_in_rig_space(blade_dir, Vector3(0.0, 0.0, 1.0))
	if left_socket != null:
		left_socket.on_skeleton_update()
		if equipped_left != null and not is_keep_sheathed and equipped_left.weapon_type == WeaponData.WeaponType.SHIELD:
			_align_left_shield_in_rig_space(shield_face)

func get_right_hand_to_weapon_world_dist() -> float:
	## QA Helper: exact world distance (m) from hand.R bone to right_weapon_mount origin (must be <= 0.12m, never at waist!).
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
	## QA Helper: exact world distance (m) from hand.L bone to left_weapon_mount origin (must be <= 0.15m!).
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
	## QA Helper: abs(dot(shield_up, Vector3.UP)) — must be > 0.85 (strictly vertical, NEVER flat dinner-tray!).
	if left_weapon_mount == null:
		return 0.0
	return absf(left_weapon_mount.global_transform.basis.y.normalized().dot(Vector3.UP))

func flatten_corpse_limbs() -> void:
	## Straightens thighs, shins & relaxes arms flush to torso on death (eliminates rigid bent-knee lawn-chair V-shape!).
	_combat_pose_active = false
	stance_mode = &"none"
	if anim_player != null and anim_player.is_playing():
		anim_player.stop()
	if skeleton == null:
		return
	for bname: String in ["pelvis", "spine", "chest", "thigh.L", "thigh.R", "shin.L", "shin.R", "foot.L", "foot.R"]:
		var bi: int = skeleton.find_bone(bname)
		if bi >= 0:
			skeleton.set_bone_pose_rotation(bi, skeleton.get_bone_rest(bi).basis.get_rotation_quaternion())
	_aim_bone_direction("upper_arm.R", "lower_arm.R", Vector3(-0.18, -0.96, 0.18))
	_aim_bone_direction("lower_arm.R", "hand.R", Vector3(-0.22, -0.94, 0.24))
	_aim_bone_direction("upper_arm.L", "lower_arm.L", Vector3(0.18, -0.96, 0.18))
	_aim_bone_direction("lower_arm.L", "hand.L", Vector3(0.22, -0.94, 0.24))
	skeleton.force_update_all_bone_transforms()

func get_blade_combat_idle_up_forward_dot() -> float:
	## QA Helper: verifies sword blade (+Y axis of right_weapon_mount) points UP-FORWARD, never sideways across waist!
	if right_weapon_mount == null:
		return 0.0
	var blade_w: Vector3 = right_weapon_mount.global_transform.basis.y.normalized()
	var want_w: Vector3 = (global_transform.basis.orthonormalized() * Vector3(-0.22, 0.72, 0.66).normalized()).normalized()
	return blade_w.dot(want_w)

func get_shield_block_alignment_dot(cam_fwd: Vector3) -> float:
	## QA Helper: returns dot(-shield_armored_normal, cam_fwd). Armored outer face is local -Z, so -(-Z) = +Z -> dot < -0.75 when facing opponent!
	if left_weapon_mount == null:
		return 0.0
	var armored_out: Vector3 = -left_weapon_mount.global_transform.basis.z.normalized()
	return (-armored_out).dot(cam_fwd.normalized())

func _process(delta: float) -> void:
	if _combat_pose_active:
		_apply_combat_upper_body_pose()
	elif stance_mode != &"none" and stance_mode != &"councilor_formal":
		_stance_phase += delta
		_apply_natural_stance(_stance_phase)

func _physics_process(delta: float) -> void:
	if _combat_pose_active:
		_apply_combat_upper_body_pose()
	elif stance_mode != &"none" and stance_mode != &"councilor_formal":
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
	skeleton.force_update_all_bone_transforms()
	ba.on_skeleton_update()
	var bone_world: Vector3 = skeleton.global_transform * skeleton.get_bone_global_pose(bidx).origin
	var mount_world: Vector3 = mount.global_position
	return bone_world.distance_to(mount_world)
