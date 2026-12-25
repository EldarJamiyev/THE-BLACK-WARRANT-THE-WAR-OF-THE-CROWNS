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
	if _armor_shader == null:
		_armor_shader = load("res://shaders/medieval_armor.gdshader") as Shader
	var mat: Material = null
	if _armor_shader != null:
		var sm := ShaderMaterial.new()
		sm.shader = _armor_shader
		sm.set_shader_parameter("base_color", base_col)
		sm.set_shader_parameter("trim_color", trim_col)
		sm.set_shader_parameter("metallic_val", clampf(metallic, 0.0, 0.78))
		sm.set_shader_parameter("roughness_val", maxf(0.36, roughness))
		sm.set_shader_parameter("wear_amount", 0.48)
		var fnrm: Texture2D = Vault.load_pbr_tex("forged_steel", "normal")
		var frgh: Texture2D = Vault.load_pbr_tex("forged_steel", "roughness")
		if fnrm != null and frgh != null:
			sm.set_shader_parameter("normal_tex", fnrm)
			sm.set_shader_parameter("rough_tex", frgh)
			sm.set_shader_parameter("use_pbr_maps", true)
		mat = sm
	else:
		var std := StandardMaterial3D.new()
		std.albedo_color = base_col
		std.metallic = minf(metallic, 0.75)
		std.roughness = maxf(roughness, 0.38)
		mat = std
	for mi: MeshInstance3D in _mesh_instances:
		if is_instance_valid(mi):
			mi.material_override = mat

func apply_character_regalia(archetype: StringName) -> void:
	## Attaches sculpted multi-material northern medieval fur mantles, flowing wind-animated capes,
	## visored helms/circlets, heraldic chest plaques, belts, and fluted pauldrons via BoneAttachment3D.
	if skeleton == null:
		return
	if _cape_shader == null:
		_cape_shader = load("res://shaders/cape_cloth.gdshader") as Shader

	var chest_att: BoneAttachment3D = _attach_socket(&"chest", "RegaliaChest")
	var head_att: BoneAttachment3D = _attach_socket(&"head", "RegaliaHead")
	var pelvis_att: BoneAttachment3D = _attach_socket(&"pelvis", "RegaliaPelvis")

	var brass_mat := StandardMaterial3D.new()
	brass_mat.albedo_color = Color(0.78, 0.61, 0.28)
	brass_mat.metallic = 0.88
	brass_mat.roughness = 0.28

	var steel_mat := StandardMaterial3D.new()
	steel_mat.albedo_color = Color(0.24, 0.26, 0.30)
	steel_mat.metallic = 0.84
	steel_mat.roughness = 0.32

	var dark_fur_mat := StandardMaterial3D.new()
	dark_fur_mat.albedo_texture = Vault.load_art_texture("assets/textures/micro/forest-floor.webp")
	dark_fur_mat.albedo_color = Color(0.16, 0.14, 0.13)
	dark_fur_mat.roughness = 0.96

	var crimson_mat := StandardMaterial3D.new()
	crimson_mat.albedo_color = Color(0.48, 0.11, 0.12)
	crimson_mat.roughness = 0.82

	var leather_mat := StandardMaterial3D.new()
	leather_mat.albedo_color = Color(0.20, 0.13, 0.08)
	leather_mat.roughness = 0.78

	# 1. Leather War-Belt + Hammered-Brass Buckle on Pelvis (every warrior & noble)
	var belt := MeshInstance3D.new()
	var bm := CylinderMesh.new()
	bm.top_radius = 0.195
	bm.bottom_radius = 0.205
	bm.height = 0.075
	bm.radial_segments = 14
	belt.mesh = bm
	belt.material_override = leather_mat
	belt.position = Vector3(0.0, 0.04, 0.0)
	pelvis_att.add_child(belt)

	var buckle := MeshInstance3D.new()
	var bkm := BoxMesh.new()
	bkm.size = Vector3(0.085, 0.068, 0.04)
	buckle.mesh = bkm
	buckle.material_override = brass_mat
	buckle.position = Vector3(0.0, 0.04, 0.195)
	pelvis_att.add_child(buckle)

	# 2. Archetype-specific Mantle, Cape, Helmet/Circlet & Heraldic Accents
	match archetype:
		&"eldar":
			# Thick black-wolf-fur northern shoulder mantle + twin brass clasp medallions
			_add_fur_mantle(chest_att, dark_fur_mat, brass_mat, 1.08)
			# Fluted blackened steel gorget & crimson-gold House Garamov chest crest
			_add_chest_crest(chest_att, crimson_mat, brass_mat)
			# Flowing wind-animated black & crimson-lined Sovereign Cape
			_add_flowing_cape(chest_att, Color(0.08, 0.085, 0.10), Color(0.46, 0.10, 0.11), 1.32, 0.68)
			# Sovereign Northern Brow-Crown & Steel Visor Band on head
			_add_helm_crown(head_att, brass_mat, steel_mat, true)
			# Sword scabbard slung cleanly at left hip
			var scab := MeshInstance3D.new()
			var scm := CylinderMesh.new()
			scm.top_radius = 0.026
			scm.bottom_radius = 0.016
			scm.height = 0.82
			scab.mesh = scm
			scab.material_override = leather_mat
			scab.position = Vector3(0.24, -0.26, -0.06)
			scab.rotation_degrees = Vector3(-28.0, 0.0, 16.0)
			pelvis_att.add_child(scab)
		&"aliya":
			var plum_fur := StandardMaterial3D.new()
			plum_fur.albedo_color = Color(0.32, 0.11, 0.16)
			plum_fur.roughness = 0.86
			_add_fur_mantle(chest_att, plum_fur, brass_mat, 0.94)
			_add_flowing_cape(chest_att, Color(0.24, 0.08, 0.12), Color(0.14, 0.06, 0.08), 1.24, 0.58)
			# Golden Sovereign Consort Circlet
			var circ := MeshInstance3D.new()
			var cm := TorusMesh.new()
			cm.inner_radius = 0.105
			cm.outer_radius = 0.122
			circ.mesh = cm
			circ.material_override = brass_mat
			circ.position = Vector3(0.0, 0.14, 0.0)
			head_att.add_child(circ)
		&"cedric":
			_add_fur_mantle(chest_att, dark_fur_mat, brass_mat, 1.0)
			_add_chest_crest(chest_att, crimson_mat, brass_mat)
			_add_flowing_cape(chest_att, Color(0.10, 0.105, 0.12), Color(0.38, 0.10, 0.11), 1.22, 0.60)
			_add_helm_crown(head_att, brass_mat, steel_mat, false)
		&"korvin":
			_add_fur_mantle(chest_att, leather_mat, brass_mat, 0.96)
			# Rolled Deep Reach geological blueprint tube at hip
			var tube := MeshInstance3D.new()
			var tm := CylinderMesh.new()
			tm.top_radius = 0.036
			tm.bottom_radius = 0.036
			tm.height = 0.42
			tube.mesh = tm
			var vmat := StandardMaterial3D.new()
			vmat.albedo_color = Color(0.82, 0.76, 0.62)
			tube.material_override = vmat
			tube.position = Vector3(-0.22, -0.02, 0.05)
			tube.rotation_degrees = Vector3(0.0, 0.0, 72.0)
			pelvis_att.add_child(tube)
			_add_flowing_cape(chest_att, Color(0.18, 0.16, 0.14), Color(0.28, 0.22, 0.16), 1.12, 0.52)
		&"alistair":
			_add_fur_mantle(chest_att, dark_fur_mat, brass_mat, 0.98)
			# Chancellor's Golden Chain of Office across chest
			var chain := MeshInstance3D.new()
			var chm := TorusMesh.new()
			chm.inner_radius = 0.13
			chm.outer_radius = 0.16
			chain.mesh = chm
			chain.material_override = brass_mat
			chain.position = Vector3(0.0, 0.08, 0.06)
			chain.rotation_degrees = Vector3(-68.0, 0.0, 0.0)
			chest_att.add_child(chain)
			_add_flowing_cape(chest_att, Color(0.20, 0.13, 0.09), Color(0.42, 0.28, 0.14), 1.22, 0.58)
		&"black_banner":
			_add_helm_crown(head_att, brass_mat, steel_mat, false)
			_add_flowing_cape(chest_att, Color(0.11, 0.12, 0.14), Color(0.42, 0.11, 0.11), 1.12, 0.54)
		&"hostile":
			# Spangenhelm iron ridge + crimson ragged war-cloak
			var ridge := MeshInstance3D.new()
			var rm := BoxMesh.new()
			rm.size = Vector3(0.04, 0.18, 0.24)
			ridge.mesh = rm
			ridge.material_override = steel_mat
			ridge.position = Vector3(0.0, 0.18, 0.0)
			head_att.add_child(ridge)
			_add_flowing_cape(chest_att, Color(0.36, 0.10, 0.10), Color(0.14, 0.06, 0.06), 1.10, 0.52)

func _add_fur_mantle(chest_att: BoneAttachment3D, fur_mat: Material, brass_mat: Material, sc: float) -> void:
	# Sculpted 7-segment layered northern wolf-fur shoulder pelt (hugs collarbones naturally, zero thick torus ring!)
	for i: int in range(7):
		var frac: float = float(i) / 6.0 - 0.5
		var ang: float = frac * PI * 1.15
		var tuft := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = (0.095 - absf(frac) * 0.025) * sc
		sm.height = 0.13 * sc
		sm.radial_segments = 10
		sm.rings = 6
		tuft.mesh = sm
		tuft.material_override = fur_mat
		tuft.position = Vector3(sin(ang) * 0.21 * sc, 0.145 - absf(frac) * 0.03, -cos(ang) * 0.13 * sc + 0.02)
		tuft.scale = Vector3(1.15, 0.78, 0.92)
		chest_att.add_child(tuft)

	# Fluted metallic shoulder pauldron caps with hammered-brass trim on left & right shoulders
	var steel_cap := StandardMaterial3D.new()
	steel_cap.albedo_color = Color(0.20, 0.22, 0.26)
	steel_cap.metallic = 0.85
	steel_cap.roughness = 0.30
	for sx_s: float in [-1.0, 1.0]:
		var pauld := MeshInstance3D.new()
		var pm := SphereMesh.new()
		pm.radius = 0.12 * sc
		pm.height = 0.15 * sc
		pm.radial_segments = 12
		pm.rings = 6
		pauld.mesh = pm
		pauld.material_override = steel_cap
		pauld.position = Vector3(sx_s * 0.24 * sc, 0.10, 0.0)
		pauld.scale = Vector3(0.95, 0.72, 1.08)
		chest_att.add_child(pauld)

		var trim := MeshInstance3D.new()
		var tm := TorusMesh.new()
		tm.inner_radius = 0.095 * sc
		tm.outer_radius = 0.112 * sc
		trim.mesh = tm
		trim.material_override = brass_mat
		trim.position = Vector3(sx_s * 0.24 * sc, 0.055, 0.0)
		trim.rotation_degrees = Vector3(0.0, 0.0, sx_s * 18.0)
		chest_att.add_child(trim)

	# Twin hammered-brass cloak clasp medallions on front collarbones
	for sx: float in [-0.125, 0.125]:
		var clasp := MeshInstance3D.new()
		var cm := CylinderMesh.new()
		cm.top_radius = 0.030
		cm.bottom_radius = 0.030
		cm.height = 0.018
		clasp.mesh = cm
		clasp.material_override = brass_mat
		clasp.position = Vector3(sx * sc, 0.125, 0.155)
		clasp.rotation_degrees = Vector3(82.0, 0.0, 0.0)
		chest_att.add_child(clasp)

func _add_chest_crest(chest_att: BoneAttachment3D, crimson_mat: Material, brass_mat: Material) -> void:
	# Pointed heraldic heater-shield crest on chestplate (upper block + tapered base diamond)
	var frame := MeshInstance3D.new()
	var fm := BoxMesh.new()
	fm.size = Vector3(0.115, 0.115, 0.024)
	frame.mesh = fm
	frame.material_override = brass_mat
	frame.position = Vector3(0.0, 0.02, 0.172)
	frame.rotation_degrees = Vector3(0.0, 0.0, 45.0)
	chest_att.add_child(frame)

	var core := MeshInstance3D.new()
	var cm := BoxMesh.new()
	cm.size = Vector3(0.088, 0.088, 0.028)
	core.mesh = cm
	core.material_override = crimson_mat
	core.position = Vector3(0.0, 0.02, 0.175)
	core.rotation_degrees = Vector3(0.0, 0.0, 45.0)
	chest_att.add_child(core)

func _add_helm_crown(head_att: BoneAttachment3D, brass_mat: Material, steel_mat: Material, is_sovereign: bool) -> void:
	# Hammered-steel sallet kettle brim + forged visor bar + brass brow band
	var brim := MeshInstance3D.new()
	var bm := CylinderMesh.new()
	bm.top_radius = 0.12
	bm.bottom_radius = 0.165 if is_sovereign else 0.185
	bm.height = 0.065
	bm.radial_segments = 14
	brim.mesh = bm
	brim.material_override = steel_mat
	brim.position = Vector3(0.0, 0.16, -0.01)
	head_att.add_child(brim)

	var band := MeshInstance3D.new()
	var bdm := TorusMesh.new()
	bdm.inner_radius = 0.112
	bdm.outer_radius = 0.132
	band.mesh = bdm
	band.material_override = brass_mat
	band.position = Vector3(0.0, 0.145, 0.0)
	head_att.add_child(band)

	if is_sovereign:
		# Deep unshaded visor eye-slit cavity + forged brass nasal/visor bar (Fix #8)
		var slit_mat := StandardMaterial3D.new()
		slit_mat.albedo_color = Color(0.01, 0.01, 0.012)
		slit_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		var slit := MeshInstance3D.new()
		var slm := BoxMesh.new()
		slm.size = Vector3(0.155, 0.032, 0.035)
		slit.mesh = slm
		slit.material_override = slit_mat
		slit.position = Vector3(0.0, 0.115, 0.108)
		head_att.add_child(slit)

		var visor := MeshInstance3D.new()
		var vm := BoxMesh.new()
		vm.size = Vector3(0.026, 0.125, 0.032)
		visor.mesh = vm
		visor.material_override = brass_mat
		visor.position = Vector3(0.0, 0.095, 0.124)
		head_att.add_child(visor)

func _add_flowing_cape(chest_att: BoneAttachment3D, outer_col: Color, inner_col: Color, length: float, width: float) -> void:
	# Tapered trapezoidal medieval cloak (narrow at shoulder clasps, gracefully flared at hem!)
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var cols: int = 6
	var rows: int = 10
	for r: int in range(rows):
		var v0: float = float(r) / float(rows)
		var v1: float = float(r + 1) / float(rows)
		var w0: float = lerpf(width * 0.56, width * 1.05, v0)
		var w1: float = lerpf(width * 0.56, width * 1.05, v1)
		var y0: float = -v0 * length
		var y1: float = -v1 * length
		var z0: float = -0.17 - v0 * 0.14
		var z1: float = -0.17 - v1 * 0.14
		for c: int in range(cols):
			var u0: float = float(c) / float(cols)
			var u1: float = float(c + 1) / float(cols)
			var p00 := Vector3((u0 - 0.5) * w0, y0, z0)
			var p10 := Vector3((u1 - 0.5) * w0, y0, z0)
			var p01 := Vector3((u0 - 0.5) * w1, y1, z1)
			var p11 := Vector3((u1 - 0.5) * w1, y1, z1)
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
		sm.set_shader_parameter("wind_strength", 0.065)
		sm.set_shader_parameter("wind_speed", 2.0)
		var wnrm: Texture2D = Vault.load_pbr_tex("wool_fabric", "normal")
		var wrgh: Texture2D = Vault.load_pbr_tex("wool_fabric", "roughness")
		if wnrm != null and wrgh != null:
			sm.set_shader_parameter("fabric_normal", wnrm)
			sm.set_shader_parameter("fabric_rough", wrgh)
			sm.set_shader_parameter("use_fabric_maps", true)
		cape.material_override = sm
	cape.position = Vector3(0.0, 0.14, 0.0)
	chest_att.add_child(cape)

func set_stance_mode(mode: StringName) -> void:
	stance_mode = mode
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
		&"sovereign_ready":
			# Dignified regal standing stance: arms naturally lowered at sides, sword held low-ready, shield braced cleanly at hip
			_aim_bone_direction("upper_arm.R", "lower_arm.R", Vector3(-0.16, -0.96, -0.22))
			_aim_bone_direction("lower_arm.R", "hand.R", Vector3(-0.10, -0.68, -0.72))
			_aim_bone_direction("upper_arm.L", "lower_arm.L", Vector3(0.18, -0.95, -0.24))
			_aim_bone_direction("lower_arm.L", "hand.L", Vector3(-0.08, -0.62, -0.78))
		&"shieldwall_brace":
			# Battle-ready medieval shieldwall guard: shield arm raised diagonally across chest, weapon arm poised for thrust/slash
			_aim_bone_direction("upper_arm.R", "lower_arm.R", Vector3(-0.22, -0.82, -0.52))
			_aim_bone_direction("lower_arm.R", "hand.R", Vector3(-0.06, -0.28, -0.95))
			_aim_bone_direction("upper_arm.L", "lower_arm.L", Vector3(0.16, -0.78, -0.60))
			_aim_bone_direction("lower_arm.L", "hand.L", Vector3(-0.55, -0.18, -0.81))
		&"councilor_formal":
			# Dignified aristocratic standing stance: arms naturally down at sides, forearms gently folded forward
			_aim_bone_direction("upper_arm.R", "lower_arm.R", Vector3(-0.14, -0.98, -0.12))
			_aim_bone_direction("lower_arm.R", "hand.R", Vector3(0.32, -0.72, -0.62))
			_aim_bone_direction("upper_arm.L", "lower_arm.L", Vector3(0.14, -0.98, -0.12))
			_aim_bone_direction("lower_arm.L", "hand.L", Vector3(-0.32, -0.72, -0.62))
		&"halberd_guard":
			# Marshal standing at attention holding halberd upright in right hand, left arm relaxed at side
			_aim_bone_direction("upper_arm.R", "lower_arm.R", Vector3(-0.22, -0.88, -0.42))
			_aim_bone_direction("lower_arm.R", "hand.R", Vector3(-0.08, -0.18, -0.98))
			_aim_bone_direction("upper_arm.L", "lower_arm.L", Vector3(0.14, -0.98, -0.10))
			_aim_bone_direction("lower_arm.L", "hand.L", Vector3(-0.20, -0.80, -0.56))
	skeleton.force_update_all_bone_transforms()
	if right_socket != null:
		right_socket.on_skeleton_update()
	if left_socket != null:
		left_socket.on_skeleton_update()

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
	# Add subtle outward 18-deg angle on left-hand shields so polearms never clip shields (Fix #14)
	var extra_rot := Vector3(0.0, 18.0, 0.0) if (is_left and weapon.weapon_type == WeaponData.WeaponType.SHIELD) else Vector3.ZERO
	grip.rotation_degrees = weapon.grip_offset_rot_deg + extra_rot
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
	skeleton.force_update_all_bone_transforms()
	ba.on_skeleton_update()
	var bone_world: Vector3 = skeleton.global_transform * skeleton.get_bone_global_pose(bidx).origin
	var mount_world: Vector3 = mount.global_position
	return bone_world.distance_to(mount_world)
