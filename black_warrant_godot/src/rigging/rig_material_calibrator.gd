class_name RigMaterialCalibrator
extends RefCounted
## RigMaterialCalibrator — Extracted runtime PBR material calibration, regalia capes,
## contact shadows, dropped-weapon RigidBody3D builder, and 20-bone courtier pose helpers.
## Never mutates canonical .glb files on disk.

static var _armor_shader: Shader = null
static var _cape_shader: Shader = null


static func calibrate_medieval_materials(mesh_instances: Array[MeshInstance3D], hide_baked_weapon_mats: bool = false) -> void:
	for mi: MeshInstance3D in mesh_instances:
		if not is_instance_valid(mi) or mi.mesh == null:
			continue
		for s_i: int in range(mi.mesh.get_surface_count()):
			var smat: Material = mi.get_active_material(s_i)
			if not (smat is BaseMaterial3D):
				continue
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


static func apply_armor_palette(mesh_instances: Array[MeshInstance3D], base_col: Color, metallic: float = 0.74, roughness: float = 0.40, trim_col: Color = Color(0.74, 0.58, 0.28)) -> void:
	var tint := Color(clampf(base_col.r * 1.65, 0.16, 0.92), clampf(base_col.g * 1.65, 0.16, 0.92), clampf(base_col.b * 1.65, 0.16, 0.92), 1.0)
	for mi: MeshInstance3D in mesh_instances:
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
					dup.albedo_color = dup.albedo_color.lerp(dup.albedo_color * tint, 0.86 if avg_luma > 0.60 else 0.55)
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


static func build_ground_contact_shadow() -> MeshInstance3D:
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
	return disc


static func build_flowing_cape(outer_col: Color, inner_col: Color, length: float, width: float) -> MeshInstance3D:
	if _cape_shader == null:
		_cape_shader = load("res://shaders/cape_cloth.gdshader") as Shader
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
		var z0_b: float = -0.15 - v0 * 0.08
		var z1_b: float = -0.15 - v1 * 0.08
		for c: int in range(cols):
			var u0: float = float(c) / float(cols)
			var u1: float = float(c + 1) / float(cols)
			var p00 := Vector3((u0 - 0.5) * w0, y0, z0_b + sin(u0 * PI * 5.0) * 0.020 * v0)
			var p10 := Vector3((u1 - 0.5) * w0, y0, z0_b + sin(u1 * PI * 5.0) * 0.020 * v0)
			var p01 := Vector3((u0 - 0.5) * w1, y1, z1_b + sin(u0 * PI * 5.0) * 0.020 * v1)
			var p11 := Vector3((u1 - 0.5) * w1, y1, z1_b + sin(u1 * PI * 5.0) * 0.020 * v1)
			st.set_uv(Vector2(u0, v0)); st.set_normal(Vector3(0, 0, -1)); st.add_vertex(p00)
			st.set_uv(Vector2(u1, v0)); st.set_normal(Vector3(0, 0, -1)); st.add_vertex(p10)
			st.set_uv(Vector2(u1, v1)); st.set_normal(Vector3(0, 0, -1)); st.add_vertex(p11)
			st.set_uv(Vector2(u0, v0)); st.set_normal(Vector3(0, 0, -1)); st.add_vertex(p00)
			st.set_uv(Vector2(u1, v1)); st.set_normal(Vector3(0, 0, -1)); st.add_vertex(p11)
			st.set_uv(Vector2(u0, v1)); st.set_normal(Vector3(0, 0, -1)); st.add_vertex(p01)
	var cape := MeshInstance3D.new()
	cape.name = "FlowingCape3D"
	cape.mesh = st.commit()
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
	return cape


static func sync_cape_to_chest(cape_node: MeshInstance3D, skeleton: Skeleton3D, hide_cape: bool) -> void:
	if cape_node == null or not is_instance_valid(cape_node):
		return
	if hide_cape:
		cape_node.visible = false
		return
	cape_node.visible = true
	if skeleton == null:
		return
	var ch_idx: int = skeleton.find_bone("chest")
	if ch_idx < 0:
		return
	var ch_xf: Transform3D = skeleton.get_bone_global_pose(ch_idx)
	var horiz_fwd := Vector3(ch_xf.basis.z.x, 0.0, ch_xf.basis.z.z)
	var yaw: float = atan2(horiz_fwd.x, horiz_fwd.z) if horiz_fwd.length_squared() > 0.001 else 0.0
	var lean_dot: float = clampf(ch_xf.basis.y.normalized().dot(horiz_fwd.normalized() if horiz_fwd.length_squared() > 0.001 else Vector3.BACK), -0.35, 0.55)
	var back_dir := Vector3(-sin(yaw), 0.0, -cos(yaw))
	cape_node.position = ch_xf.origin + Vector3(0.0, 0.14, 0.0) + back_dir * 0.01
	cape_node.basis = (Basis(Vector3.UP, yaw) * Basis(Vector3.RIGHT, -clampf(lean_dot * 0.30, -0.12, 0.22))).orthonormalized()


static func set_cape_motion(cape_node: MeshInstance3D, speed_ratio: float) -> void:
	if cape_node == null or not is_instance_valid(cape_node) or not (cape_node.material_override is ShaderMaterial):
		return
	var csm: ShaderMaterial = cape_node.material_override as ShaderMaterial
	var sr: float = clampf(speed_ratio, 0.0, 1.0)
	csm.set_shader_parameter("move_sway", sr)
	csm.set_shader_parameter("wind_strength", lerpf(0.045, 0.135, sr))
	csm.set_shader_parameter("wind_speed", lerpf(1.7, 3.6, sr))


static func create_dropped_weapon_body(
	mount: Node3D,
	rig_root: Node3D,
	target_parent: Node3D,
	node_name: String,
	box_size: Vector3,
	mass: float,
	pos_offset: Vector3,
	yaw_offset: float,
	init_vel: Vector3
) -> RigidBody3D:
	if mount == null or mount.get_child_count() == 0:
		return null
	var rb := RigidBody3D.new()
	rb.name = node_name
	rb.collision_layer = 0
	rb.collision_mask = 1
	rb.mass = mass
	rb.linear_damp = 4.5
	rb.angular_damp = 8.0
	rb.lock_rotation = true
	var col := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = box_size
	col.shape = box
	rb.add_child(col)
	target_parent.add_child(rb)
	for ch: Node in mount.get_children():
		ch.reparent(rb, false)
		if ch is Node3D:
			(ch as Node3D).position = Vector3.ZERO
			(ch as Node3D).rotation = Vector3.ZERO
	var p: Vector3 = rig_root.global_position + pos_offset
	p.y = rig_root.global_position.y + 0.07
	rb.global_position = p
	rb.global_rotation = Vector3(deg_to_rad(88.0), rig_root.global_rotation.y + yaw_offset, 0.0)
	rb.linear_velocity = init_vel
	return rb


static func apply_war_standard_cloth_shader(node: Node) -> void:
	if _cape_shader == null:
		_cape_shader = load("res://shaders/cape_cloth.gdshader") as Shader
	if node is MeshInstance3D and (node as MeshInstance3D).mesh != null:
		var mi: MeshInstance3D = node as MeshInstance3D
		var is_cloth: bool = false
		var total_v: int = 0
		for s_i: int in range(mi.mesh.get_surface_count()):
			var smat: Material = mi.get_active_material(s_i)
			var mname: String = smat.resource_name.to_lower() if smat != null else ""
			if mname.contains("cloth") or mname.contains("banner") or mi.name.to_lower().contains("cloth") or mi.name.to_lower().contains("banner"):
				is_cloth = true
			var arrs: Array = mi.mesh.surface_get_arrays(s_i)
			if arrs.size() > Mesh.ARRAY_VERTEX and arrs[Mesh.ARRAY_VERTEX] is PackedVector3Array:
				total_v += (arrs[Mesh.ARRAY_VERTEX] as PackedVector3Array).size()
		if is_cloth and _cape_shader != null:
			var sm := ShaderMaterial.new()
			sm.shader = _cape_shader
			sm.set_shader_parameter("cloth_color", Color(0.10, 0.10, 0.12))
			sm.set_shader_parameter("trim_color", Color(0.56, 0.14, 0.14))
			sm.set_shader_parameter("wind_strength", 0.095)
			sm.set_shader_parameter("wind_speed", 3.1)
			sm.set_shader_parameter("move_sway", 0.38)
			if total_v < 48:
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
			for s_i2: int in range(mi.mesh.get_surface_count()):
				mi.set_surface_override_material(s_i2, sm)
	for c: Node in node.get_children():
		apply_war_standard_cloth_shader(c)


static func apply_matte_weapon_materials(node: Node) -> void:
	if node is MeshInstance3D and (node as MeshInstance3D).mesh != null:
		var mi: MeshInstance3D = node as MeshInstance3D
		for s_i: int in range(mi.mesh.get_surface_count()):
			var smat: Material = mi.get_active_material(s_i)
			if not (smat is BaseMaterial3D):
				continue
			var bm: BaseMaterial3D = smat.duplicate() as BaseMaterial3D
			var mname: String = bm.resource_name.to_lower()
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


static func aim_bone_direction(skeleton: Skeleton3D, rest_pose_cache: Dictionary, bname: String, child_name: String, desired_dir: Vector3) -> void:
	if skeleton == null or not rest_pose_cache.has(bname) or not rest_pose_cache.has(child_name):
		return
	var b_info: Dictionary = rest_pose_cache[bname] as Dictionary
	var c_info: Dictionary = rest_pose_cache[child_name] as Dictionary
	var b_idx: int = int(b_info["idx"])
	var b_rest: Transform3D = b_info["global_rest"] as Transform3D
	var c_rest: Transform3D = c_info["global_rest"] as Transform3D
	var rest_dir: Vector3 = (c_rest.origin - b_rest.origin).normalized()
	if rest_dir.length_squared() < 0.001:
		return
	var target_global_q: Quaternion = Quaternion(rest_dir, desired_dir.normalized()) * b_rest.basis.get_rotation_quaternion()
	var parent_idx: int = skeleton.get_bone_parent(b_idx)
	var parent_global_q: Quaternion = Quaternion.IDENTITY
	if parent_idx >= 0:
		skeleton.force_update_bone_child_transform(parent_idx)
		parent_global_q = skeleton.get_bone_global_pose(parent_idx).basis.get_rotation_quaternion()
	skeleton.set_bone_pose_rotation(b_idx, (parent_global_q.inverse() * target_global_q).normalized())
	skeleton.force_update_bone_child_transform(b_idx)


static func apply_court_arm_adduction(skeleton: Skeleton3D, rest_pose_cache: Dictionary, stance_idx: int) -> void:
	if skeleton == null:
		return
	var ua_l := Vector3(-0.08, -0.99, 0.08); var la_l := Vector3(-0.26, -0.88, 0.38)
	var ua_r := Vector3(0.08, -0.99, 0.08);  var la_r := Vector3(0.26, -0.88, 0.38)
	match stance_idx % 4:
		1:
			ua_l = Vector3(-0.06, -0.98, 0.14); la_l = Vector3(-0.42, -0.74, 0.52)
			ua_r = Vector3(0.08, -0.99, 0.08);  la_r = Vector3(0.28, -0.88, 0.36)
		2:
			ua_l = Vector3(-0.08, -0.98, 0.18); la_l = Vector3(-0.50, -0.64, 0.58)
			ua_r = Vector3(0.08, -0.98, 0.18);  la_r = Vector3(0.50, -0.64, 0.58)
		3:
			ua_l = Vector3(-0.07, -0.99, 0.12); la_l = Vector3(-0.30, -0.85, 0.42)
			ua_r = Vector3(0.06, -0.98, 0.16);  la_r = Vector3(0.40, -0.76, 0.52)
	aim_bone_direction(skeleton, rest_pose_cache, "upper_arm.L", "lower_arm.L", ua_l)
	aim_bone_direction(skeleton, rest_pose_cache, "lower_arm.L", "hand.L", la_l)
	aim_bone_direction(skeleton, rest_pose_cache, "upper_arm.R", "lower_arm.R", ua_r)
	aim_bone_direction(skeleton, rest_pose_cache, "lower_arm.R", "hand.R", la_r)
	skeleton.force_update_all_bone_transforms()


static func apply_courtier_stance(skeleton: Skeleton3D, rest_pose_cache: Dictionary, stance_mode: StringName, t: float) -> void:
	if skeleton == null or stance_mode == &"none":
		return
	if rest_pose_cache.has("chest"):
		var ch_idx: int = int((rest_pose_cache["chest"] as Dictionary)["idx"])
		var ch_rest_q: Quaternion = skeleton.get_bone_rest(ch_idx).basis.get_rotation_quaternion()
		skeleton.set_bone_pose_rotation(ch_idx, ch_rest_q * Quaternion.from_euler(Vector3(sin(t * 1.65) * 0.025, 0.0, 0.0)))
	if stance_mode == &"aliya_regal":
		aim_bone_direction(skeleton, rest_pose_cache, "upper_arm.R", "lower_arm.R", Vector3(-0.08, -0.99, 0.08))
		aim_bone_direction(skeleton, rest_pose_cache, "lower_arm.R", "hand.R", Vector3(0.22, -0.84, 0.48))
		aim_bone_direction(skeleton, rest_pose_cache, "upper_arm.L", "lower_arm.L", Vector3(0.08, -0.99, 0.08))
		aim_bone_direction(skeleton, rest_pose_cache, "lower_arm.L", "hand.L", Vector3(-0.22, -0.84, 0.48))
	elif stance_mode == &"councilor_formal":
		aim_bone_direction(skeleton, rest_pose_cache, "upper_arm.R", "lower_arm.R", Vector3(-0.12, -0.98, 0.14))
		aim_bone_direction(skeleton, rest_pose_cache, "lower_arm.R", "hand.R", Vector3(0.28, -0.74, 0.60))
		aim_bone_direction(skeleton, rest_pose_cache, "upper_arm.L", "lower_arm.L", Vector3(0.12, -0.98, 0.14))
		aim_bone_direction(skeleton, rest_pose_cache, "lower_arm.L", "hand.L", Vector3(-0.28, -0.74, 0.60))
	skeleton.force_update_all_bone_transforms()
