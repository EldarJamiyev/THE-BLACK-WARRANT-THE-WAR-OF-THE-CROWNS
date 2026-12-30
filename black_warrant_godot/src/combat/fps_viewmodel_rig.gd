class_name FpsViewmodelRig
extends Node3D
## FpsViewmodelRig — Sculpted First-Person Plate Gauntlets + Equipped Longsword/Halberd/Crossbow + Kite Shield.
## Uses procedural ArrayMesh armor plates (zero primitive BoxMesh/CylinderMesh stubs) mounted to Camera3D
## with TransformOracle orthonormal basis alignment and smooth sprint/draw FOV shifts.

const R_REST_POS := Vector3(0.36, -0.34, -0.62)
const R_REST_ROT := Vector3(-16.0, -10.0, 12.0)
const L_REST_POS := Vector3(-0.36, -0.34, -0.56)
const L_REST_ROT := Vector3(8.0, 28.0, -6.0)
const FPS_NEAR_PLANE: float = 0.06
const TPS_NEAR_PLANE: float = 0.10

var _right_arm_pivot: Node3D = null
var _left_arm_pivot: Node3D = null
var _right_weapon_mount: Node3D = null
var _left_shield_mount: Node3D = null
var _viewmodel_meshes: Array[MeshInstance3D] = []
var _bob_phase: float = 0.0
var _parry_punch: float = 0.0
var _right_weapon_id: String = ""
var _left_weapon_id: String = ""

func _ready() -> void:
	visible = false
	_build_armored_gauntlets()

static func configure_fps_camera(cam: Camera3D, fps_enabled: bool) -> void:
	if cam == null or not is_instance_valid(cam):
		return
	cam.near = FPS_NEAR_PLANE if fps_enabled else TPS_NEAR_PLANE

static func compute_fov_offset(speed_ratio: float, is_drawing_bow: bool) -> float:
	var sprint_kick: float = clampf(speed_ratio, 0.0, 1.0) * 6.0
	var draw_zoom: float = -10.0 if is_drawing_bow else 0.0
	return sprint_kick + draw_zoom

func _build_armored_gauntlets() -> void:
	var steel_mat: StandardMaterial3D = Vault.make_pbr_material("forged_steel", Color(0.22, 0.24, 0.28), Vector3(1.5, 1.5, 1.5), true, 0.34, 0.80)
	var leather_mat: StandardMaterial3D = Vault.make_pbr_material("dark_oak", Color(0.18, 0.13, 0.10), Vector3(1.5, 1.5, 1.5), true, 0.82, 0.08)
	var brass_mat := StandardMaterial3D.new()
	brass_mat.albedo_color = Color(0.76, 0.60, 0.28)
	brass_mat.metallic = 0.82
	brass_mat.roughness = 0.34

	_right_arm_pivot = Node3D.new()
	_right_arm_pivot.name = "FPS_RightArmPivot"
	_right_arm_pivot.position = R_REST_POS
	_right_arm_pivot.basis = TransformOracle.basis_from_forward_up(Vector3.FORWARD, Vector3.UP)
	_right_arm_pivot.rotation_degrees = R_REST_ROT
	add_child(_right_arm_pivot)
	_build_single_arm_mesh(_right_arm_pivot, 1.0, steel_mat, leather_mat, brass_mat)

	_right_weapon_mount = Node3D.new()
	_right_weapon_mount.name = "FPS_RightWeaponMount"
	_right_weapon_mount.position = Vector3(-0.02, 0.04, -0.14)
	_right_arm_pivot.add_child(_right_weapon_mount)

	_left_arm_pivot = Node3D.new()
	_left_arm_pivot.name = "FPS_LeftArmPivot"
	_left_arm_pivot.position = L_REST_POS
	_left_arm_pivot.basis = TransformOracle.basis_from_forward_up(Vector3.FORWARD, Vector3.UP)
	_left_arm_pivot.rotation_degrees = L_REST_ROT
	add_child(_left_arm_pivot)
	_build_single_arm_mesh(_left_arm_pivot, -1.0, steel_mat, leather_mat, brass_mat)

	_left_shield_mount = Node3D.new()
	_left_shield_mount.name = "FPS_LeftShieldMount"
	_left_shield_mount.position = Vector3(-0.06, 0.02, -0.12)
	_left_arm_pivot.add_child(_left_shield_mount)

func _build_tapered_tube_mesh(r_front: float, r_back: float, z_front: float, z_back: float, segs: int, flute_amp: float) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i: int in range(segs):
		var a0: float = float(i) * TAU / float(segs)
		var a1: float = float(i + 1) * TAU / float(segs)
		var f0: float = 1.0 + sin(a0 * 4.0) * flute_amp
		var f1: float = 1.0 + sin(a1 * 4.0) * flute_amp
		var p00 := Vector3(cos(a0) * r_front * f0, sin(a0) * r_front * 0.90 * f0, z_front)
		var p10 := Vector3(cos(a1) * r_front * f1, sin(a1) * r_front * 0.90 * f1, z_front)
		var p11 := Vector3(cos(a1) * r_back * f1, sin(a1) * r_back * 0.92 * f1, z_back)
		var p01 := Vector3(cos(a0) * r_back * f0, sin(a0) * r_back * 0.92 * f0, z_back)
		st.set_uv(Vector2(float(i) / float(segs), 0.0)); st.add_vertex(p00)
		st.set_uv(Vector2(float(i + 1) / float(segs), 0.0)); st.add_vertex(p10)
		st.set_uv(Vector2(float(i + 1) / float(segs), 1.0)); st.add_vertex(p11)
		st.set_uv(Vector2(float(i) / float(segs), 0.0)); st.add_vertex(p00)
		st.set_uv(Vector2(float(i + 1) / float(segs), 1.0)); st.add_vertex(p11)
		st.set_uv(Vector2(float(i) / float(segs), 1.0)); st.add_vertex(p01)
		# Front & back bevel caps
		st.add_vertex(Vector3(0.0, 0.0, z_front)); st.add_vertex(p10); st.add_vertex(p00)
		st.add_vertex(Vector3(0.0, 0.0, z_back)); st.add_vertex(p01); st.add_vertex(p11)
	st.generate_normals()
	return st.commit()

func _build_sculpted_plate_mesh(half_w: float, half_h: float, z_front: float, z_back: float, dome: float) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var fl := Vector3(-half_w * 0.86, -half_h * 0.80, z_front)
	var fr := Vector3(half_w * 0.86, -half_h * 0.80, z_front)
	var ft_r := Vector3(half_w * 0.78, half_h * 0.92, z_front)
	var ft_l := Vector3(-half_w * 0.78, half_h * 0.92, z_front)
	var bl := Vector3(-half_w, -half_h, z_back)
	var br := Vector3(half_w, -half_h, z_back)
	var bt_r := Vector3(half_w, half_h, z_back)
	var bt_l := Vector3(-half_w, half_h, z_back)
	var crest := Vector3(0.0, half_h + dome, (z_front + z_back) * 0.5)
	# Top domed knuckles/metacarpal ridge
	st.add_vertex(ft_l); st.add_vertex(ft_r); st.add_vertex(crest)
	st.add_vertex(ft_r); st.add_vertex(bt_r); st.add_vertex(crest)
	st.add_vertex(bt_r); st.add_vertex(bt_l); st.add_vertex(crest)
	st.add_vertex(bt_l); st.add_vertex(ft_l); st.add_vertex(crest)
	# Sides, bottom & front/back plates
	var quads: Array = [
		[fl, fr, ft_r, ft_l],
		[br, bl, bt_l, bt_r],
		[bl, fl, ft_l, bt_l],
		[fr, br, bt_r, ft_r],
		[bl, br, fr, fl]
	]
	for q: Array in quads:
		st.add_vertex(q[0] as Vector3); st.add_vertex(q[1] as Vector3); st.add_vertex(q[2] as Vector3)
		st.add_vertex(q[0] as Vector3); st.add_vertex(q[2] as Vector3); st.add_vertex(q[3] as Vector3)
	st.generate_normals()
	return st.commit()

func _build_single_arm_mesh(parent: Node3D, side_sign: float, steel_mat: Material, leather_mat: Material, brass_mat: Material) -> void:
	# Fluted forged-steel vambrace (procedural ArrayMesh)
	var forearm := MeshInstance3D.new()
	forearm.mesh = _build_tapered_tube_mesh(0.042, 0.056, -0.02, 0.32, 12, 0.04)
	forearm.material_override = steel_mat
	forearm.position = Vector3(0.0, -0.015, 0.0)
	forearm.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(forearm)
	_viewmodel_meshes.append(forearm)

	# Hammered brass wrist collar ring
	var cuff := MeshInstance3D.new()
	cuff.mesh = _build_tapered_tube_mesh(0.047, 0.049, -0.032, -0.002, 12, 0.02)
	cuff.material_override = brass_mat
	cuff.position = Vector3(0.0, -0.002, 0.0)
	cuff.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(cuff)
	_viewmodel_meshes.append(cuff)

	# Articulated domed metacarpal gauntlet plate
	var hand := MeshInstance3D.new()
	hand.mesh = _build_sculpted_plate_mesh(0.046, 0.030, -0.142, -0.024, 0.014)
	hand.material_override = steel_mat
	hand.position = Vector3(0.0, 0.008, 0.0)
	hand.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(hand)
	_viewmodel_meshes.append(hand)

	# Curved leather palm & finger wrap gripping weapon hilt
	var glove := MeshInstance3D.new()
	glove.mesh = _build_sculpted_plate_mesh(0.042, 0.026, -0.172, -0.095, 0.008)
	glove.material_override = leather_mat
	glove.position = Vector3(-0.012 * side_sign, -0.012, 0.0)
	glove.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(glove)
	_viewmodel_meshes.append(glove)

func sync_equipped_weapons(right_id: String, left_id: String, show_weapons: bool = true) -> void:
	if _right_weapon_mount == null or _left_shield_mount == null:
		return
	if right_id != _right_weapon_id:
		_right_weapon_id = right_id
		for c: Node in _right_weapon_mount.get_children():
			c.queue_free()
		if not right_id.is_empty():
			var wd: WeaponData = WeaponData.make_preset(right_id)
			var inst: Node3D = WeaponSocketRig.load_glb_instance(wd.mesh_path)
			if inst != null:
				WeaponSocketRig.apply_matte_weapon_materials(inst)
				_disable_shadows_recursive(inst)
				if right_id == "wpn_black_banner_halberd":
					inst.scale = Vector3.ONE * 0.68
					inst.rotation_degrees = Vector3(-28.0, 82.0, 8.0)
					inst.position = Vector3(0.0, -0.06, -0.08)
				else:
					inst.scale = Vector3.ONE * 0.84
					inst.rotation_degrees = Vector3(-34.0, 12.0, 14.0)
					inst.position = Vector3(-0.02, -0.02, -0.06)
				_right_weapon_mount.add_child(inst)

	if left_id != _left_weapon_id:
		_left_weapon_id = left_id
		for c: Node in _left_shield_mount.get_children():
			c.queue_free()
		if not left_id.is_empty():
			var ld: WeaponData = WeaponData.make_preset(left_id)
			var s_inst: Node3D = WeaponSocketRig.load_glb_instance(ld.mesh_path)
			if s_inst != null:
				WeaponSocketRig.apply_matte_weapon_materials(s_inst)
				_disable_shadows_recursive(s_inst)
				s_inst.scale = Vector3.ONE * 0.76
				s_inst.rotation_degrees = Vector3(6.0, 148.0, -4.0)
				s_inst.position = Vector3(-0.08, -0.06, -0.10)
				_left_shield_mount.add_child(s_inst)

	_right_weapon_mount.visible = show_weapons and not right_id.is_empty()
	_left_shield_mount.visible = show_weapons and not left_id.is_empty()

func _disable_shadows_recursive(node: Node) -> void:
	if node is MeshInstance3D:
		(node as MeshInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for c: Node in node.get_children():
		_disable_shadows_recursive(c)

func trigger_parry_punch() -> void:
	_parry_punch = 1.0

func has_visible_viewmodel_meshes() -> bool:
	if not visible or not is_visible_in_tree():
		return false
	for mi: MeshInstance3D in _viewmodel_meshes:
		if is_instance_valid(mi) and mi.is_visible_in_tree():
			return true
	return false

func update_viewmodel(delta: float, speed_ratio: float, combat: DirectionalCombatState, show_weapons: bool) -> void:
	if not visible or _right_arm_pivot == null or _left_arm_pivot == null:
		return
	if _right_weapon_mount != null:
		_right_weapon_mount.visible = show_weapons and not _right_weapon_id.is_empty()
	if _left_shield_mount != null:
		_left_shield_mount.visible = show_weapons and not _left_weapon_id.is_empty() and (combat == null or combat.shield_hp > 0.0)

	_parry_punch = maxf(0.0, _parry_punch - delta * 5.2)
	var sr: float = clampf(speed_ratio, 0.0, 1.0)
	_bob_phase += delta * lerpf(2.2, 10.5, sr)
	var bob_x: float = cos(_bob_phase) * lerpf(0.004, 0.022, sr)
	var bob_y: float = absf(sin(_bob_phase)) * lerpf(0.003, 0.020, sr)

	var r_pos: Vector3 = R_REST_POS + Vector3(bob_x, -bob_y, 0.0)
	var r_rot: Vector3 = R_REST_ROT
	var l_pos: Vector3 = L_REST_POS + Vector3(-bob_x * 0.7, -bob_y * 0.7, 0.0)
	var l_rot: Vector3 = L_REST_ROT

	if not show_weapons:
		r_pos = Vector3(0.30 + bob_x, -0.39 - bob_y, -0.44)
		r_rot = Vector3(-42.0, -10.0, 6.0)
		l_pos = Vector3(-0.30 - bob_x, -0.39 - bob_y, -0.44)
		l_rot = Vector3(-42.0, 10.0, -6.0)
	elif combat != null:
		match combat.phase:
			DirectionalCombatState.CombatPhase.CHAMBER:
				match combat.active_dir:
					DirectionalCombatState.AttackDir.LEFT:
						r_pos = Vector3(0.48, -0.26, -0.58); r_rot = Vector3(-16.0, -42.0, -54.0)
					DirectionalCombatState.AttackDir.RIGHT:
						r_pos = Vector3(0.14, -0.26, -0.58); r_rot = Vector3(-16.0, 38.0, 52.0)
					DirectionalCombatState.AttackDir.OVERHEAD:
						r_pos = Vector3(0.32, -0.08, -0.60); r_rot = Vector3(18.0, -14.0, 14.0)
					DirectionalCombatState.AttackDir.THRUST:
						r_pos = Vector3(0.34, -0.28, -0.44); r_rot = Vector3(-68.0, -4.0, 12.0)
			DirectionalCombatState.CombatPhase.ACTIVE:
				var s: float = combat.get_active_swing_progress()
				var ease_s: float = 1.0 - pow(1.0 - s, 2.2)
				match combat.active_dir:
					DirectionalCombatState.AttackDir.LEFT:
						r_pos = Vector3(0.52, -0.26, -0.44).lerp(Vector3(-0.28, -0.28, -0.56), ease_s)
						r_rot = Vector3(-16.0, -52.0, -64.0).lerp(Vector3(-12.0, 68.0, 56.0), ease_s)
					DirectionalCombatState.AttackDir.RIGHT:
						r_pos = Vector3(0.04, -0.26, -0.42).lerp(Vector3(0.58, -0.28, -0.56), ease_s)
						r_rot = Vector3(-14.0, 48.0, 66.0).lerp(Vector3(-12.0, -64.0, -52.0), ease_s)
					DirectionalCombatState.AttackDir.OVERHEAD:
						r_pos = Vector3(0.24, 0.14, -0.38).lerp(Vector3(0.18, -0.44, -0.62), ease_s)
						r_rot = Vector3(46.0, -8.0, 8.0).lerp(Vector3(-82.0, -4.0, 6.0), ease_s)
					DirectionalCombatState.AttackDir.THRUST:
						var lunge: float = sin(s * PI)
						r_pos = Vector3(0.30, -0.28, -0.26 - lunge * 0.44)
						r_rot = Vector3(-84.0, -2.0, 8.0)
			DirectionalCombatState.CombatPhase.BLOCKING:
				if combat.has_shield and combat.shield_hp > 0.0:
					l_pos = Vector3(-0.14, -0.18, -0.42 - _parry_punch * 0.10)
					l_rot = Vector3(4.0, 46.0, -10.0)
					r_pos = Vector3(0.38, -0.36, -0.46)
					r_rot = Vector3(-8.0, -18.0, 18.0)
				else:
					r_pos = Vector3(0.08, -0.16, -0.44 - _parry_punch * 0.08)
					r_rot = Vector3(-8.0, 42.0, 62.0)
			DirectionalCombatState.CombatPhase.BASHING:
				var bp: float = sin(clampf(combat.phase_time / DirectionalCombatState.BASH_DURATION, 0.0, 1.0) * PI)
				l_pos = Vector3(-0.14, -0.20, -0.42 - bp * 0.28)
				l_rot = Vector3(-10.0, 52.0, -4.0)
			DirectionalCombatState.CombatPhase.STAGGERED:
				r_pos = Vector3(0.46, -0.48, -0.40); r_rot = Vector3(-40.0, -26.0, 28.0)
				l_pos = Vector3(-0.46, -0.48, -0.40); l_rot = Vector3(-36.0, 22.0, -24.0)

	var k: float = 1.0 - exp(-20.0 * delta)
	_right_arm_pivot.position = _right_arm_pivot.position.lerp(r_pos, k)
	var r_q: Quaternion = TransformOracle.shortest_arc_slerp(
		_right_arm_pivot.basis.get_rotation_quaternion(),
		Basis.from_euler(r_rot * (PI / 180.0)).get_rotation_quaternion(),
		k
	)
	_right_arm_pivot.basis = Basis(r_q).orthonormalized()
	_left_arm_pivot.position = _left_arm_pivot.position.lerp(l_pos, k)
	_left_arm_pivot.basis = TransformOracle.slerp_basis(
		_left_arm_pivot.basis,
		Basis.from_euler(l_rot * (PI / 180.0)),
		k
	)
