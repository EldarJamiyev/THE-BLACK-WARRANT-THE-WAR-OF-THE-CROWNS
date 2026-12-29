class_name CourtNPC
extends StaticBody3D
## CourtNPC — Interactive rigged court officer inside Blackthorne Keep Great Hall (Layer 6: Interact).
## Supports paired conversational routines, subtle breathing & torso weight-shift, smooth 4m head/eye look-at,
## and soft alpha camera-distance fade (eliminating black Bayer checkerboard dithering).

@export var character_id: String = "aliya_jamiyeva"
@export var display_name: String = "Aliya Garamov"
@export var role_title: String = "Grand Duchess · First Civil Regent"
@export var char_glb: String = "res://assets/models/characters/char_black_banner_infantry.glb"
@export var weapon_id: String = ""

var rig: WeaponSocketRig = null
var _base_yaw: float = 0.0
var _track_target: Node3D = null
var _partner_node: Node3D = null
var _routine_tag: StringName = &""
var _activity_focus_pt: Vector3 = Vector3.ZERO
var _has_activity_focus: bool = false
var _routine_phase: float = 0.0

var _head_bone_idx: int = -1
var _head_bone_rest: Quaternion = Quaternion.IDENTITY
var _neck_bone_idx: int = -1
var _neck_bone_rest: Quaternion = Quaternion.IDENTITY
var _spine_bone_idx: int = -1
var _spine_bone_rest: Quaternion = Quaternion.IDENTITY
var _chest_bone_idx: int = -1
var _chest_bone_rest: Quaternion = Quaternion.IDENTITY
var _head_yaw_cur: float = 0.0
var _head_pitch_cur: float = 0.0

var _mesh_nodes: Array[MeshInstance3D] = []
var _fade_mats: Array[BaseMaterial3D] = []
var _is_fading: bool = false
var _is_far_throttled: bool = false
var _court_stance_idx: int = 0
var _sway_phase: float = 0.0
var _pose_accum: float = 0.0
var _slot_stagger: float = 0.0

func setup_npc(cid: String, dname: String, rtitle: String, glb: String, wid: String = "", stance: StringName = &"councilor_formal", armor_tint: Color = Color(0.28, 0.27, 0.29), archetype: StringName = &"cedric") -> void:
	character_id = cid
	display_name = dname
	role_title = rtitle
	char_glb = glb
	weapon_id = wid
	_base_yaw = rotation.y
	_sway_phase = float(abs(cid.hash()) % 100) * 0.0628
	_slot_stagger = float(abs(cid.hash()) % 4) * 0.024
	_pose_accum = _slot_stagger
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
		rig.calibrate_medieval_materials(false)
		_court_stance_idx = abs(cid.hash()) % 4
		if rig.has_mixamo_library():
			rig.set_stance_mode(&"keep_relaxed")
			rig.set_anim_tick_hz(18.0)
			_is_far_throttled = true
			if rig.anim_player != null:
				rig.anim_player.advance(randf_range(0.0, 2.2))
			rig.set_court_adduction_stance(_court_stance_idx)
	elif archetype == &"cedric":
		rig.apply_armor_palette(armor_tint, 0.62, 0.40)
		rig.apply_character_regalia(archetype)
	else:
		_apply_courtier_garb_palette(rig, archetype)
		rig.apply_character_regalia(archetype)
	if archetype != &"sculpted":
		rig.set_stance_mode(stance)

	if rig.skeleton != null:
		_head_bone_idx = _find_bone_any(rig.skeleton, ["head", "Head", "mixamorig_Head"])
		if _head_bone_idx >= 0:
			_head_bone_rest = rig.skeleton.get_bone_rest(_head_bone_idx).basis.get_rotation_quaternion()
		_neck_bone_idx = _find_bone_any(rig.skeleton, ["neck", "Neck", "mixamorig_Neck"])
		if _neck_bone_idx >= 0:
			_neck_bone_rest = rig.skeleton.get_bone_rest(_neck_bone_idx).basis.get_rotation_quaternion()
		_spine_bone_idx = _find_bone_any(rig.skeleton, ["spine.001", "spine", "Spine", "mixamorig_Spine"])
		if _spine_bone_idx >= 0:
			_spine_bone_rest = rig.skeleton.get_bone_rest(_spine_bone_idx).basis.get_rotation_quaternion()
		_chest_bone_idx = _find_bone_any(rig.skeleton, ["spine.002", "spine.003", "chest", "Spine2", "mixamorig_Spine2"])
		if _chest_bone_idx >= 0:
			_chest_bone_rest = rig.skeleton.get_bone_rest(_chest_bone_idx).basis.get_rotation_quaternion()

	if not weapon_id.is_empty():
		rig.equip_weapon(WeaponData.make_preset(weapon_id))

	_mesh_nodes.clear()
	_fade_mats.clear()
	_cache_soft_fade_materials(rig)

	# Flat radial contact shadow decal flush on flagstones (zero raised cylinder stands)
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

func _find_bone_any(skel: Skeleton3D, names: Array[String]) -> int:
	for n: String in names:
		var idx: int = skel.find_bone(n)
		if idx >= 0:
			return idx
	return -1

func set_look_target(tgt: Node3D) -> void:
	_track_target = tgt

func set_conversation_partner(partner: Node3D, routine_tag: StringName, phase_offset: float = 0.0) -> void:
	_partner_node = partner
	_routine_tag = routine_tag
	_routine_phase = phase_offset

func set_activity_routine(routine_tag: StringName, focus_point: Vector3) -> void:
	_routine_tag = routine_tag
	_activity_focus_pt = focus_point
	_has_activity_focus = true

func _process(delta: float) -> void:
	if rig == null or not is_visible_in_tree():
		return
	_sway_phase += delta

	var dist: float = 99.0
	var to_p := Vector3.ZERO
	if _track_target != null and is_instance_valid(_track_target):
		to_p = _track_target.global_position - global_position
		to_p.y = 0.0
		dist = to_p.length()
		var want_far: bool = dist > 8.0
		if want_far != _is_far_throttled:
			_is_far_throttled = want_far
			rig.set_anim_tick_hz(16.0 if want_far else 60.0)

	# Determine target body yaw: greet Eldar within 4.0m, otherwise converse with paired partner or inspect activity prop
	var target_yaw: float = _base_yaw
	var want_head_yaw: float = 0.0
	var want_head_pitch: float = 0.0
	var eldar_near: bool = (dist < 4.0 and dist > 0.35 and _track_target != null and is_instance_valid(_track_target))

	if eldar_near:
		var eldar_yaw: float = atan2(to_p.x, to_p.z)
		target_yaw = eldar_yaw
		want_head_yaw = clampf(wrapf(eldar_yaw - rotation.y, -PI, PI), deg_to_rad(-38.0), deg_to_rad(38.0))
		want_head_pitch = clampf(-0.04 + (0.04 if dist < 1.8 else 0.0), -0.16, 0.14)
	elif _partner_node != null and is_instance_valid(_partner_node):
		var to_partner: Vector3 = _partner_node.global_position - global_position
		to_partner.y = 0.0
		if to_partner.length_squared() > 0.01:
			target_yaw = atan2(to_partner.x, to_partner.z)
		# Conversational cadence: subtle listening/speaking nods & glancing between ledger/map and partner
		var conv_wave: float = sin(_sway_phase * 0.95 + _routine_phase)
		var speaking: float = smoothstep(0.15, 0.65, conv_wave)
		want_head_yaw = sin(_sway_phase * 0.48 + _routine_phase) * 0.16
		var downward_study: float = -0.16 if (_routine_tag == &"grain_ledgers" or _routine_tag == &"border_maps") else 0.0
		want_head_pitch = lerpf(downward_study, sin(_sway_phase * 2.8 + _routine_phase) * 0.08, speaking)
	elif _has_activity_focus:
		var to_prop: Vector3 = _activity_focus_pt - global_position
		to_prop.y = 0.0
		if to_prop.length_squared() > 0.01:
			target_yaw = atan2(to_prop.x, to_prop.z)
		# Armory blade inspection micro-motion (glancing along blade length)
		want_head_yaw = sin(_sway_phase * 0.62) * 0.22
		want_head_pitch = -0.10 + sin(_sway_phase * 1.15) * 0.07
	else:
		want_head_yaw = sin(_sway_phase * 0.36) * 0.11
		want_head_pitch = sin(_sway_phase * 0.55) * 0.04

	rotation.y = lerp_angle(rotation.y, target_yaw, 1.0 - exp(-delta * 3.4))

	# Distance-tiered bone pose updates so distant skeletons do NOT force 60Hz GPU compute re-skinning!
	var pose_interval: float = 0.0 if dist < 6.5 else (0.065 if dist < 12.5 else 0.14)
	_pose_accum += delta
	if _pose_accum >= pose_interval:
		var dt_eff: float = _pose_accum
		_pose_accum = 0.0
		var breath: float = sin(_sway_phase * 1.65)
		var shift: float = sin(_sway_phase * 0.52 + _routine_phase * 0.5)
		rig.rotation.z = shift * 0.014
		if rig.skeleton != null:
			if dist < 9.5:
				if _spine_bone_idx >= 0:
					var q_spine: Quaternion = _spine_bone_rest * Quaternion.from_euler(Vector3(breath * 0.016, shift * 0.032, shift * 0.015))
					rig.skeleton.set_bone_pose_rotation(_spine_bone_idx, q_spine)
				if _chest_bone_idx >= 0:
					var q_chest: Quaternion = _chest_bone_rest * Quaternion.from_euler(Vector3(breath * 0.022, shift * 0.024, 0.0))
					rig.skeleton.set_bone_pose_rotation(_chest_bone_idx, q_chest)
			var h_damp: float = 1.0 - exp(-dt_eff * 5.8)
			_head_yaw_cur = lerpf(_head_yaw_cur, want_head_yaw, h_damp)
			_head_pitch_cur = lerpf(_head_pitch_cur, want_head_pitch, h_damp)
			if _neck_bone_idx >= 0 and dist < 10.5:
				var q_neck: Quaternion = _neck_bone_rest * Quaternion.from_euler(Vector3(_head_pitch_cur * 0.35, _head_yaw_cur * 0.38, 0.0))
				rig.skeleton.set_bone_pose_rotation(_neck_bone_idx, q_neck)
			if _head_bone_idx >= 0:
				var q_head: Quaternion = _head_bone_rest * Quaternion.from_euler(Vector3(_head_pitch_cur * 0.65, _head_yaw_cur * 0.62, 0.0))
				rig.skeleton.set_bone_pose_rotation(_head_bone_idx, q_head)

	# Soft alpha camera-distance fade gated to near NPCs (zero Bayer checkerboard, zero distant camera queries!)
	if dist < 3.6:
		var cam: Camera3D = get_viewport().get_camera_3d()
		if cam != null:
			var cam_d: float = cam.global_position.distance_to(global_position + Vector3(0.0, 1.45, 0.0))
			var alpha: float = clampf((cam_d - 0.52) / 0.68, 0.0, 1.0)
			_apply_soft_camera_fade(alpha)
	elif _is_fading:
		_apply_soft_camera_fade(1.0)

func _apply_soft_camera_fade(alpha: float) -> void:
	var want_fade: bool = alpha < 0.995
	if not want_fade and not _is_fading:
		return
	_is_fading = want_fade
	var vis: bool = alpha > 0.04
	for mi: MeshInstance3D in _mesh_nodes:
		if is_instance_valid(mi):
			mi.transparency = 0.0
			mi.visible = vis
	for bm: BaseMaterial3D in _fade_mats:
		if is_instance_valid(bm):
			bm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA if want_fade else BaseMaterial3D.TRANSPARENCY_DISABLED
			var c: Color = bm.albedo_color
			c.a = alpha if want_fade else 1.0
			bm.albedo_color = c

func _cache_soft_fade_materials(node: Node) -> void:
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		_mesh_nodes.append(mi)
		if mi.mesh != null:
			for s_i: int in range(mi.mesh.get_surface_count()):
				var smat: Material = mi.get_active_material(s_i)
				if smat is BaseMaterial3D:
					var dup: BaseMaterial3D = smat.duplicate() as BaseMaterial3D
					mi.set_surface_override_material(s_i, dup)
					_fade_mats.append(dup)
	for c: Node in node.get_children():
		_cache_soft_fade_materials(c)

func get_interact_label() -> String:
	if character_id == "cedric_ravenshield":
		return "Parley or 1v1 Honor Spar with %s" % display_name
	return "Parley with %s" % display_name

func _apply_courtier_garb_palette(node: Node, archetype: StringName) -> void:
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		if mi.mesh != null:
			for s_i: int in range(mi.mesh.get_surface_count()):
				var smat: Material = mi.get_active_material(s_i)
				if smat is BaseMaterial3D:
					var bm: BaseMaterial3D = smat.duplicate() as BaseMaterial3D
					var mn: String = bm.resource_name.to_lower()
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
