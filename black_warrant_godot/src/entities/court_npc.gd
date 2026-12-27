class_name CourtNPC
extends StaticBody3D
## CourtNPC — Interactive rigged court officer inside Blackthorne Keep Great Hall (Layer 6: Interact).

@export var character_id: String = "aliya_jamiyeva"
@export var display_name: String = "Aliya Jamiyeva"
@export var role_title: String = "Sovereign Consort"
@export var char_glb: String = "res://assets/models/characters/char_black_banner_infantry.glb"
@export var weapon_id: String = ""

var rig: WeaponSocketRig = null
var _base_yaw: float = 0.0
var _track_target: Node3D = null
var _head_bone_idx: int = -1
var _head_bone_rest: Quaternion = Quaternion.IDENTITY
var _mesh_nodes: Array[GeometryInstance3D] = []
var _is_far_throttled: bool = false
var _court_stance_idx: int = 0

func setup_npc(cid: String, dname: String, rtitle: String, glb: String, wid: String = "", stance: StringName = &"councilor_formal", armor_tint: Color = Color(0.28, 0.27, 0.29), archetype: StringName = &"cedric") -> void:
	character_id = cid
	display_name = dname
	role_title = rtitle
	char_glb = glb
	weapon_id = wid
	_base_yaw = rotation.y
	# Layer 3 (Ally/NPC solid body blocks Eldar walking through councilors without collapsing Layer 1 SpringArm3D!) + Layer 6 Interactable
	collision_layer = (1 << 2) | (1 << 5)
	collision_mask = 0

	var col := CollisionShape3D.new()
	var cap := CapsuleShape3D.new()
	cap.radius = 0.62
	cap.height = 1.90
	col.shape = cap
	col.position = Vector3(0.0, 0.95, 0.0)
	add_child(col)

	rig = WeaponSocketRig.new()
	add_child(rig)
	rig.setup_character(char_glb, false)
	if archetype == &"sculpted":
		# Keep full GPU skinning + relaxed medieval court idle active on all 28-bone rigs (ZERO detached-skin A-pose freezing!)
		rig.calibrate_medieval_materials(false)
		_court_stance_idx = abs(cid.hash()) % 4
		if rig.has_mixamo_library():
			rig.set_stance_mode(&"keep_relaxed")
			rig.set_anim_tick_hz(18.0)
			_is_far_throttled = true
			if rig.anim_player != null:
				rig.anim_player.advance(randf_range(0.0, 2.2))
			rig.apply_court_arm_adduction(_court_stance_idx)
	elif archetype == &"cedric":
		rig.apply_armor_palette(armor_tint, 0.62, 0.40)
		rig.apply_character_regalia(archetype)
	else:
		_apply_courtier_garb_palette(rig, archetype)
		rig.apply_character_regalia(archetype)
	if archetype != &"sculpted":
		rig.set_stance_mode(stance)
	if rig.skeleton != null:
		_head_bone_idx = rig.skeleton.find_bone("head")
		if _head_bone_idx >= 0:
			_head_bone_rest = rig.skeleton.get_bone_rest(_head_bone_idx).basis.get_rotation_quaternion()
	_mesh_nodes.clear()
	_collect_geometry_nodes(rig)
	if not weapon_id.is_empty():
		rig.equip_weapon(WeaponData.make_preset(weapon_id))
	# Flat radial contact shadow decal flush on flagstones (zero raised plastic action-figure cylinder stand!)
	var sh := MeshInstance3D.new()
	sh.name = "ContactShadowDecal"
	var qm := QuadMesh.new()
	qm.size = Vector2(0.95, 0.95)
	qm.orientation = PlaneMesh.FACE_Y
	sh.mesh = qm
	var grad := Gradient.new()
	grad.offsets = PackedFloat32Array([0.0, 0.55, 1.0])
	grad.colors = PackedColorArray([Color(0.01, 0.01, 0.01, 0.52), Color(0.01, 0.01, 0.01, 0.22), Color(0.01, 0.01, 0.01, 0.0)])
	var gtex := GradientTexture2D.new()
	gtex.gradient = grad
	gtex.fill = GradientTexture2D.FILL_RADIAL
	gtex.fill_from = Vector2(0.5, 0.5)
	gtex.fill_to = Vector2(0.5, 0.0)
	gtex.width = 64
	gtex.height = 64
	var smat := StandardMaterial3D.new()
	smat.albedo_texture = gtex
	smat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	smat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	smat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	sh.material_override = smat
	sh.position = Vector3(0.0, 0.005, 0.0)
	add_child(sh)

	# Removed overlapping raw Label3D — KeepHUD projects clean 2D Control nameplates with distance fade & collision separation (Fix #37 & #77)!

var _sway_phase: float = 0.0

func set_look_target(tgt: Node3D) -> void:
	_track_target = tgt

func _process(delta: float) -> void:
	if rig == null or not is_visible_in_tree():
		return
	_sway_phase += delta
	# Maintain natural adducted court arm stance atop live Mixamo torso/breathing evaluation (zero flared A-pose arms!)
	if rig.has_mixamo_library():
		rig.apply_court_arm_adduction(_court_stance_idx)
	# Quiet deference: orient toward Eldar Garamov (+Z character forward), throttle distant animation ticks (18 Hz > 8m, 60 Hz <= 8m),
	# apply smooth head LookAt within 4.8m, and hardware dither-fade if camera gets within 0.85m (zero camera-inside-head clipping!)
	if _track_target != null and is_instance_valid(_track_target):
		var to_p: Vector3 = _track_target.global_position - global_position
		to_p.y = 0.0
		var dist: float = to_p.length()
		var want_far: bool = dist > 8.0
		if want_far != _is_far_throttled:
			_is_far_throttled = want_far
			rig.set_anim_tick_hz(16.0 if want_far else 60.0)
		var target_yaw: float = _base_yaw
		if dist < 5.5 and dist > 0.45:
			target_yaw = atan2(to_p.x, to_p.z)
		rotation.y = lerp_angle(rotation.y, target_yaw, 1.0 - exp(-delta * 3.4))
		# Smooth head-look tracking (+/- 35 deg) when Eldar approaches within 4.8m
		if _head_bone_idx >= 0 and rig.skeleton != null and dist < 4.8 and dist > 0.35:
			var local_yaw: float = clampf(wrapf(atan2(to_p.x, to_p.z) - rotation.y, -PI, PI), deg_to_rad(-35.0), deg_to_rad(35.0))
			var q_head: Quaternion = _head_bone_rest * Quaternion(Vector3.UP, local_yaw)
			rig.skeleton.set_bone_pose_rotation(_head_bone_idx, q_head)
		# Camera proximity dither fade (zero camera clipping inside NPC heads/capes!)
		var cam: Camera3D = get_viewport().get_camera_3d()
		if cam != null:
			var cam_d: float = cam.global_position.distance_to(global_position + Vector3(0.0, 1.45, 0.0))
			var fade: float = clampf(1.0 - ((cam_d - 0.40) / 0.55), 0.0, 0.85)
			for gm: GeometryInstance3D in _mesh_nodes:
				if is_instance_valid(gm):
					gm.transparency = fade

func _collect_geometry_nodes(node: Node) -> void:
	if node is GeometryInstance3D:
		_mesh_nodes.append(node as GeometryInstance3D)
	for c: Node in node.get_children():
		_collect_geometry_nodes(c)

func get_interact_label() -> String:
	if character_id == "cedric_ravenshield":
		return "Parley or 1v1 Honor Spar with %s" % display_name
	return "Parley with %s" % display_name

func _apply_courtier_garb_palette(node: Node, archetype: StringName) -> void:
	## Applies grounded medieval fabric/leather albedo grading ONLY to clothing slots (NEVER darkens human skin/face slots!).
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		if mi.mesh != null:
			for s_i: int in range(mi.mesh.get_surface_count()):
				var smat: Material = mi.get_active_material(s_i)
				if smat is BaseMaterial3D:
					var bm: BaseMaterial3D = smat.duplicate() as BaseMaterial3D
					var mn: String = bm.resource_name.to_lower()
					# Ensure faces/skin stay naturally lit & opaque across all courtiers!
					if mn.contains("facemap") or mn.contains("face") or mn == "bodymat":
						bm.transparency = BaseMaterial3D.TRANSPARENCY_DISABLED
						bm.albedo_color = Color(0.95, 0.84, 0.76)
						bm.roughness = 0.70
						bm.metallic = 0.0
						mi.set_surface_override_material(s_i, bm)
						continue
					if mn.contains("eye"):
						bm.transparency = BaseMaterial3D.TRANSPARENCY_DISABLED
						mi.set_surface_override_material(s_i, bm)
						continue
					if mn.contains("brass"):
						bm.albedo_color = Color(0.86, 0.68, 0.30)
						bm.metallic = 0.82
						bm.roughness = 0.32
						mi.set_surface_override_material(s_i, bm)
						continue
					if archetype == &"aliya":
						if mn.contains("material0003") or mn.contains("hair"):
							bm.albedo_color = Color(0.10, 0.075, 0.065)
							bm.roughness = 0.82
						elif mn.contains("bodymat.1") or mn.contains("collar"):
							# Replace bright white nun-like collar/trim with rich dark plum velvet!
							bm.transparency = BaseMaterial3D.TRANSPARENCY_DISABLED
							bm.albedo_color = Color(0.24, 0.09, 0.12)
							bm.roughness = 0.86
						else:
							bm.transparency = BaseMaterial3D.TRANSPARENCY_DISABLED
							bm.albedo_color = Color(0.38, 0.10, 0.15)
							bm.roughness = 0.86
						mi.set_surface_override_material(s_i, bm)
					elif archetype == &"korvin":
						if mn.contains("coat") or mn.contains("pant") or mn.contains("cloth") or mn.contains("fabric") or mn.contains("tunic"):
							bm.albedo_color = Color(0.26, 0.30, 0.36)
							bm.roughness = 0.82
							mi.set_surface_override_material(s_i, bm)
						elif mn.contains("belt"):
							bm.albedo_color = Color(0.24, 0.15, 0.09)
							bm.roughness = 0.78
							mi.set_surface_override_material(s_i, bm)
					elif archetype == &"alistair":
						if mn.contains("coat") or mn.contains("pant") or mn.contains("cloth") or mn.contains("fabric") or mn.contains("robe"):
							bm.albedo_color = Color(0.48, 0.14, 0.18)
							bm.roughness = 0.84
							mi.set_surface_override_material(s_i, bm)
	for c: Node in node.get_children():
		_apply_courtier_garb_palette(c, archetype)

func on_interact(_player: Node) -> void:
	if character_id == "cedric_ravenshield":
		Events.cedric_choice_requested.emit()
		return
	Events.parley_requested.emit(character_id)
