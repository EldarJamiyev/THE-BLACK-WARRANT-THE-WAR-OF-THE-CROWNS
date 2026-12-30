class_name KeepArchitectureBuilder
extends RefCounted
## KeepArchitectureBuilder — Pure Procedural ArrayMesh, Parchment Map, Fire Flipbook,
## Contact Shadow & OccluderInstance3D Builders for Blackthorne Keep3D (Zero Primitive Meshes).

static func append_slab_to_st(st: SurfaceTool, xf: Transform3D, sz: Vector3) -> void:
	var hx: float = sz.x * 0.5; var hy: float = sz.y * 0.5; var hz: float = sz.z * 0.5
	var faces: Array = [
		[Vector3(0, 1, 0), Vector3(-hx, hy, -hz), Vector3(hx, hy, -hz), Vector3(hx, hy, hz), Vector3(-hx, hy, hz)],
		[Vector3(0, -1, 0), Vector3(-hx, -hy, hz), Vector3(hx, -hy, hz), Vector3(hx, -hy, -hz), Vector3(-hx, -hy, -hz)],
		[Vector3(0, 0, 1), Vector3(-hx, -hy, hz), Vector3(-hx, hy, hz), Vector3(hx, hy, hz), Vector3(hx, -hy, hz)],
		[Vector3(0, 0, -1), Vector3(hx, -hy, -hz), Vector3(hx, hy, -hz), Vector3(-hx, hy, -hz), Vector3(-hx, -hy, -hz)],
		[Vector3(1, 0, 0), Vector3(hx, -hy, hz), Vector3(hx, hy, hz), Vector3(hx, hy, -hz), Vector3(hx, -hy, -hz)],
		[Vector3(-1, 0, 0), Vector3(-hx, -hy, -hz), Vector3(-hx, hy, -hz), Vector3(-hx, hy, hz), Vector3(-hx, -hy, hz)],
	]
	var uvs: Array[Vector2] = [Vector2(0, 0), Vector2(1, 0), Vector2(1, 1), Vector2(0, 1)]
	var uv_idx: Array[int] = [0, 1, 2, 0, 2, 3]
	for f_v: Variant in faces:
		var arr: Array = f_v as Array
		var nrm: Vector3 = (xf.basis * (arr[0] as Vector3)).normalized()
		var p0: Vector3 = xf * (arr[1] as Vector3); var p1: Vector3 = xf * (arr[2] as Vector3)
		var p2: Vector3 = xf * (arr[3] as Vector3); var p3: Vector3 = xf * (arr[4] as Vector3)
		var pts: Array[Vector3] = [p0, p1, p2, p0, p2, p3]
		for k: int in range(6):
			st.set_normal(nrm); st.set_uv(uvs[uv_idx[k]]); st.add_vertex(pts[k])

static func build_procedural_slab_mesh(sz: Vector3) -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	append_slab_to_st(st, Transform3D.IDENTITY, sz)
	return st.commit()

static func build_sculpted_gothic_column_mesh(bottom_r: float, top_r: float, height: float) -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var half_h: float = height * 0.5; var segs: int = 16
	var rings: Array[Vector2] = [
		Vector2(bottom_r * 1.18, -half_h), Vector2(bottom_r * 1.14, -half_h + 0.42),
		Vector2(bottom_r * 1.02, -half_h + 0.72), Vector2(bottom_r * 0.98, 0.0),
		Vector2(top_r * 0.98, half_h - 0.75), Vector2(top_r * 1.12, half_h - 0.42), Vector2(top_r * 1.18, half_h),
	]
	for r_i: int in range(rings.size() - 1):
		var r0: float = rings[r_i].x; var y0: float = rings[r_i].y
		var r1: float = rings[r_i + 1].x; var y1: float = rings[r_i + 1].y
		var v0: float = (y0 + half_h) / height; var v1: float = (y1 + half_h) / height
		var flute0: float = 0.032 if (r_i >= 2 and r_i <= 4) else 0.0
		var flute1: float = 0.032 if (r_i + 1 >= 2 and r_i + 1 <= 4) else 0.0
		for s: int in range(segs):
			var a0: float = float(s) * TAU / float(segs); var a1: float = float(s + 1) * TAU / float(segs)
			var fs0: float = 1.0 - flute0 * (1.0 if (s % 2 == 1) else 0.0)
			var fs1: float = 1.0 - flute0 * (1.0 if ((s + 1) % 2 == 1) else 0.0)
			var ft0: float = 1.0 - flute1 * (1.0 if (s % 2 == 1) else 0.0)
			var ft1: float = 1.0 - flute1 * (1.0 if ((s + 1) % 2 == 1) else 0.0)
			var p00 := Vector3(cos(a0) * r0 * fs0, y0, sin(a0) * r0 * fs0)
			var p10 := Vector3(cos(a1) * r0 * fs1, y0, sin(a1) * r0 * fs1)
			var p11 := Vector3(cos(a1) * r1 * ft1, y1, sin(a1) * r1 * ft1)
			var p01 := Vector3(cos(a0) * r1 * ft0, y1, sin(a0) * r1 * ft0)
			var u0: float = float(s) / float(segs); var u1: float = float(s + 1) / float(segs)
			st.set_uv(Vector2(u0, v0)); st.add_vertex(p00); st.set_uv(Vector2(u1, v0)); st.add_vertex(p10); st.set_uv(Vector2(u1, v1)); st.add_vertex(p11)
			st.set_uv(Vector2(u0, v0)); st.add_vertex(p00); st.set_uv(Vector2(u1, v1)); st.add_vertex(p11); st.set_uv(Vector2(u0, v1)); st.add_vertex(p01)
	st.generate_normals()
	return st.commit()

static func append_lathe_profile_to_st(st: SurfaceTool, origin: Vector3, profile: Array[Vector2], segs: int) -> void:
	for i: int in range(profile.size() - 1):
		var r0: float = profile[i].x; var y0: float = profile[i].y
		var r1: float = profile[i + 1].x; var y1: float = profile[i + 1].y
		for s: int in range(segs):
			var a0: float = float(s) * TAU / float(segs); var a1: float = float(s + 1) * TAU / float(segs)
			var p00: Vector3 = origin + Vector3(cos(a0) * r0, y0, sin(a0) * r0)
			var p10: Vector3 = origin + Vector3(cos(a1) * r0, y0, sin(a1) * r0)
			var p11: Vector3 = origin + Vector3(cos(a1) * r1, y1, sin(a1) * r1)
			var p01: Vector3 = origin + Vector3(cos(a0) * r1, y1, sin(a0) * r1)
			st.add_vertex(p00); st.add_vertex(p10); st.add_vertex(p11)
			st.add_vertex(p00); st.add_vertex(p11); st.add_vertex(p01)

static func build_vargan_hearth_rug_mesh(rx: float, rz: float) -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var segs: int = 24; var ctr := Vector3(0.0, 0.016, 0.0)
	for s: int in range(segs):
		var a0: float = float(s) * TAU / float(segs); var a1: float = float(s + 1) * TAU / float(segs)
		var w0: float = 1.0 + 0.06 * sin(a0 * 5.0); var w1: float = 1.0 + 0.06 * sin(a1 * 5.0)
		var p0 := Vector3(cos(a0) * rx * w0, 0.008, sin(a0) * rz * w0)
		var p1 := Vector3(cos(a1) * rx * w1, 0.008, sin(a1) * rz * w1)
		st.set_normal(Vector3.UP); st.set_uv(Vector2(0.5, 0.5)); st.add_vertex(ctr)
		st.set_normal(Vector3.UP); st.set_uv(Vector2(0.5 + cos(a0) * 0.5, 0.5 + sin(a0) * 0.5)); st.add_vertex(p0)
		st.set_normal(Vector3.UP); st.set_uv(Vector2(0.5 + cos(a1) * 0.5, 0.5 + sin(a1) * 0.5)); st.add_vertex(p1)
	return st.commit()

static func add_static_masonry(parent: Node3D, n: String, pos: Vector3, sz: Vector3, mat: Material) -> void:
	var body := StaticBody3D.new(); body.name = n; body.collision_layer = 1; body.position = pos
	var col := CollisionShape3D.new(); var shape := BoxShape3D.new(); shape.size = sz
	col.shape = shape; body.add_child(col)
	var mi := MeshInstance3D.new(); mi.mesh = build_procedural_slab_mesh(sz); mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; mi.gi_mode = GeometryInstance3D.GI_MODE_STATIC
	body.add_child(mi); parent.add_child(body)

static func build_keep_occluders(parent: Node3D) -> int:
	var root := Node3D.new(); root.name = "KeepOccluders3D"
	var specs: Array = [
		["Occ_NorthWall", Vector3(0.0, 5.5, -15.5), Vector3(24.0, 11.0, 1.0)],
		["Occ_SouthWall", Vector3(0.0, 5.5, 15.5), Vector3(24.0, 11.0, 1.0)],
		["Occ_WestWall", Vector3(-11.5, 5.5, 0.0), Vector3(1.0, 11.0, 32.0)],
		["Occ_EastWall", Vector3(11.5, 5.5, 0.0), Vector3(1.0, 11.0, 32.0)],
	]
	for z_p: float in [-10.0, -3.5, 3.5, 10.0]:
		for x_p: float in [-7.2, 7.2]:
			specs.append(["Occ_Col_%.0f_%.0f" % [x_p, z_p], Vector3(x_p, 5.0, z_p), Vector3(1.15, 10.0, 1.15)])
	for sp_v: Variant in specs:
		var sp: Array = sp_v as Array
		var occ := OccluderInstance3D.new(); occ.name = str(sp[0])
		var bx := BoxOccluder3D.new(); bx.size = sp[2] as Vector3
		occ.occluder = bx; occ.position = sp[1] as Vector3; root.add_child(occ)
	parent.add_child(root)
	return specs.size()

static func make_contact_shadow_tex() -> GradientTexture2D:
	var grad := Gradient.new(); grad.offsets = PackedFloat32Array([0.0, 0.55, 1.0])
	grad.colors = PackedColorArray([Color(0.01, 0.01, 0.01, 1.0), Color(0.01, 0.01, 0.01, 0.42), Color(0.01, 0.01, 0.01, 0.0)])
	var tex := GradientTexture2D.new(); tex.gradient = grad; tex.fill = GradientTexture2D.FILL_RADIAL
	tex.fill_from = Vector2(0.5, 0.5); tex.fill_to = Vector2(0.5, 0.0); tex.width = 32; tex.height = 32
	return tex

static func make_contact_shadow_node(pos: Vector3, size_xz: Vector2, alpha: float, tex: GradientTexture2D) -> MeshInstance3D:
	var mi := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = size_xz; mi.mesh = pm
	var smat := StandardMaterial3D.new(); smat.albedo_texture = tex; smat.albedo_color = Color(1.0, 1.0, 1.0, alpha)
	smat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; smat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	smat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	mi.material_override = smat; mi.position = Vector3(pos.x, maxf(0.008, pos.y), pos.z)
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return mi

static func compute_mesh_aabb(node: Node3D, parent_xf: Transform3D = Transform3D.IDENTITY) -> Dictionary:
	var has_box: bool = false; var combined := AABB(); var cur_xf: Transform3D = parent_xf * node.transform
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		if mi.mesh != null:
			var local_aabb: AABB = mi.mesh.get_aabb()
			for i: int in range(8):
				var corner: Vector3 = cur_xf * local_aabb.get_endpoint(i)
				if not has_box:
					combined = AABB(corner, Vector3.ZERO); has_box = true
				else:
					combined = combined.expand(corner)
	for child: Node in node.get_children():
		if child is Node3D:
			var sub: Dictionary = compute_mesh_aabb(child as Node3D, cur_xf)
			if bool(sub["valid"]):
				if not has_box:
					combined = sub["aabb"] as AABB; has_box = true
				else:
					combined = combined.merge(sub["aabb"] as AABB)
	return { "valid": has_box, "aabb": combined }

static func load_glb_grounded(res_path: String, uniform_scale: float, sink_y: float = 0.01) -> Node3D:
	var inst: Node3D = WeaponSocketRig.load_glb_instance(res_path)
	if inst == null:
		return null
	var wrapper := Node3D.new(); wrapper.add_child(inst)
	var res: Dictionary = compute_mesh_aabb(inst); inst.scale = Vector3.ONE * uniform_scale
	if bool(res["valid"]):
		var aabb: AABB = res["aabb"] as AABB; var center: Vector3 = aabb.get_center()
		inst.position = Vector3(-center.x * uniform_scale, -aabb.position.y * uniform_scale - sink_y, -center.z * uniform_scale)
	return wrapper

static func set_shadows_recursive(node: Node, enabled: bool) -> void:
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		if mi.name == "SplitShadowProxy3D":
			return
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if enabled else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for c: Node in node.get_children():
		set_shadows_recursive(c, enabled)

static func clean_hearth_static_fire_surfaces(node: Node) -> void:
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		if mi.mesh != null:
			for s_i: int in range(mi.mesh.get_surface_count()):
				var smat: Material = mi.get_active_material(s_i)
				if smat == null:
					continue
				var mn: String = smat.resource_name.to_lower()
				if mn == "flames" or mn == "flames2" or mn == "particle":
					var hide_m := StandardMaterial3D.new(); hide_m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
					hide_m.albedo_color = Color(0.0, 0.0, 0.0, 0.0); hide_m.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
					mi.set_surface_override_material(s_i, hide_m)
				elif mn == "burning_logs" and smat is BaseMaterial3D:
					var charred: BaseMaterial3D = smat.duplicate() as BaseMaterial3D
					charred.albedo_color = Color(0.14, 0.09, 0.07); charred.emission_enabled = true
					charred.emission = Color(0.32, 0.07, 0.015); charred.emission_energy_multiplier = 0.65; charred.roughness = 0.92
					mi.set_surface_override_material(s_i, charred)
	for c: Node in node.get_children():
		clean_hearth_static_fire_surfaces(c)

static func make_war_table_parchment_material() -> Material:
	var sh: Shader = load("res://shaders/war_table_parchment.gdshader") as Shader
	var overlay_tex: ImageTexture = generate_war_table_parchment_overlay_2048()
	if sh == null:
		var fallback := StandardMaterial3D.new(); fallback.albedo_texture = overlay_tex; fallback.roughness = 0.86
		return fallback
	var sm := ShaderMaterial.new(); sm.shader = sh; sm.set_shader_parameter("parchment_overlay", overlay_tex)
	var h_abs: String = ProjectSettings.globalize_path("res://world/heightmap.png")
	var p_abs: String = ProjectSettings.globalize_path("res://world/polity_map.png")
	var r_abs: String = ProjectSettings.globalize_path("res://world/river_map.png")
	if FileAccess.file_exists(h_abs) and FileAccess.file_exists(p_abs) and FileAccess.file_exists(r_abs):
		var h_img: Image = Image.load_from_file(h_abs); var p_img: Image = Image.load_from_file(p_abs); var r_img: Image = Image.load_from_file(r_abs)
		if h_img != null and p_img != null and r_img != null:
			sm.set_shader_parameter("heightmap_tex", ImageTexture.create_from_image(h_img))
			sm.set_shader_parameter("polity_tex", ImageTexture.create_from_image(p_img))
			sm.set_shader_parameter("river_tex", ImageTexture.create_from_image(r_img))
			sm.set_shader_parameter("use_world_maps", true)
	return sm

static func generate_war_table_parchment_overlay_2048() -> ImageTexture:
	var w: int = 2048; var h: int = 1024
	var img: Image = Image.create(w, h, false, Image.FORMAT_RGBA8); img.fill(Color(0.0, 0.0, 0.0, 0.0))
	var ink := Color(0.15, 0.10, 0.06, 0.88); var gold := Color(0.76, 0.58, 0.24, 0.94); var crimson := Color(0.54, 0.11, 0.10, 0.92)
	for ix: int in range(112, w - 112, 32):
		var tc: Color = gold if ((ix / 32) % 2 == 0) else ink
		img.fill_rect(Rect2i(ix, 66, 16, 10), tc); img.fill_rect(Rect2i(ix, h - 76, 16, 10), tc)
	for iy: int in range(76, h - 76, 32):
		var tc2: Color = gold if ((iy / 32) % 2 == 0) else ink
		img.fill_rect(Rect2i(102, iy, 10, 16), tc2); img.fill_rect(Rect2i(w - 112, iy, 10, 16), tc2)
	for corner: Vector2i in [Vector2i(150, 118), Vector2i(w - 150, 118), Vector2i(150, h - 118), Vector2i(w - 150, h - 118)]:
		_stamp_disc(img, corner.x, corner.y, 26, gold); _stamp_disc(img, corner.x, corner.y, 18, crimson); _stamp_disc(img, corner.x, corner.y, 9, gold)
	var cx: int = 330; var cy: int = 790
	_stamp_ring(img, cx, cy, 86, 5, ink); _stamp_ring(img, cx, cy, 74, 4, gold)
	for k: int in range(8):
		var ang: float = float(k) * (TAU / 8.0); var r_len: float = 112.0 if (k % 2 == 0) else 76.0
		var col_p: Color = crimson if k == 6 else (gold if (k % 2 == 0) else ink)
		_draw_thick_line(img, cx, cy, cx + int(cos(ang) * r_len), cy + int(sin(ang) * r_len), 5 if (k % 2 == 0) else 3, col_p)
	_stamp_disc(img, cx, cy, 14, gold); _stamp_disc(img, cx, cy, 6, ink)
	for seat: Array in [[920, 290, crimson], [1110, 480, gold], [1490, 620, crimson], [690, 560, ink], [1260, 260, ink]]:
		_stamp_ring(img, int(seat[0]), int(seat[1]), 22, 3, ink); _stamp_disc(img, int(seat[0]), int(seat[1]), 10, seat[2] as Color)
	return ImageTexture.create_from_image(img)

static func _stamp_disc(img: Image, cx: int, cy: int, rad: int, col: Color) -> void:
	var r2: int = rad * rad
	for dy: int in range(-rad, rad + 1):
		var py: int = cy + dy
		if py < 0 or py >= img.get_height():
			continue
		for dx: int in range(-rad, rad + 1):
			if dx * dx + dy * dy <= r2:
				var px: int = cx + dx
				if px >= 0 and px < img.get_width():
					img.set_pixel(px, py, col)

static func _stamp_ring(img: Image, cx: int, cy: int, rad: int, thick: int, col: Color) -> void:
	var ro2: int = rad * rad; var ri: int = maxi(0, rad - thick); var ri2: int = ri * ri
	for dy: int in range(-rad, rad + 1):
		var py: int = cy + dy
		if py < 0 or py >= img.get_height():
			continue
		for dx: int in range(-rad, rad + 1):
			var d2: int = dx * dx + dy * dy
			if d2 <= ro2 and d2 >= ri2:
				var px: int = cx + dx
				if px >= 0 and px < img.get_width():
					img.set_pixel(px, py, col)

static func _draw_thick_line(img: Image, x0: int, y0: int, x1: int, y1: int, width: int, col: Color) -> void:
	var steps: int = maxi(1, maxi(abs(x1 - x0), abs(y1 - y0))); var hw: int = maxi(1, width / 2)
	for s: int in range(steps + 1):
		var f: float = float(s) / float(steps)
		img.fill_rect(Rect2i(int(roundf(lerpf(float(x0), float(x1), f))) - hw, int(roundf(lerpf(float(y0), float(y1), f))) - hw, hw * 2, hw * 2), col)

static func build_war_table_pins_and_seals(parent: Node3D, tz: float, brass_mat: Material) -> void:
	var pin_st := SurfaceTool.new(); pin_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for p: Vector3 in [Vector3(-0.78, 1.108, tz - 0.34), Vector3(0.08, 1.108, tz - 0.04), Vector3(0.86, 1.108, tz + 0.16), Vector3(-0.34, 1.108, tz + 0.36), Vector3(0.42, 1.108, tz - 0.44), Vector3(-0.96, 1.108, tz + 0.18)]:
		append_lathe_profile_to_st(pin_st, p, [Vector2(0.008, 0.0), Vector2(0.011, 0.065), Vector2(0.026, 0.082), Vector2(0.032, 0.115), Vector2(0.018, 0.145), Vector2(0.004, 0.162)], 10)
	pin_st.generate_normals()
	var pin_mi := MeshInstance3D.new(); pin_mi.name = "WarTableBrassPins3D"; pin_mi.mesh = pin_st.commit()
	pin_mi.material_override = brass_mat; pin_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(pin_mi)
	var wax_mat := StandardMaterial3D.new(); wax_mat.albedo_color = Color(0.46, 0.065, 0.055); wax_mat.roughness = 0.36; wax_mat.metallic = 0.04
	var seal_st := SurfaceTool.new(); seal_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for sp: Vector3 in [Vector3(-1.38, 1.108, tz - 0.68), Vector3(1.38, 1.108, tz - 0.68), Vector3(-1.38, 1.108, tz + 0.68), Vector3(1.38, 1.108, tz + 0.68)]:
		append_lathe_profile_to_st(seal_st, sp, [Vector2(0.068, 0.0), Vector2(0.064, 0.014), Vector2(0.048, 0.011), Vector2(0.042, 0.016), Vector2(0.004, 0.015)], 12)
	seal_st.generate_normals()
	var seal_mi := MeshInstance3D.new(); seal_mi.name = "WarTableWaxSeals3D"; seal_mi.mesh = seal_st.commit()
	seal_mi.material_override = wax_mat; seal_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(seal_mi)

static func create_fire_flipbook_material() -> ShaderMaterial:
	var cell: int = 32; var grid: int = 4
	var img: Image = Image.create(cell * grid, cell * grid, false, Image.FORMAT_RGBA8)
	for frame: int in range(grid * grid):
		var fx: int = (frame % grid) * cell; var fy: int = (frame / grid) * cell
		var ph: float = float(frame) * (TAU / float(grid * grid))
		for y: int in range(cell):
			var vy: float = 1.0 - (float(y) / float(cell - 1))
			var sway: float = sin(vy * 5.2 - ph) * 0.11 * vy + cos(vy * 8.5 + ph * 2.0) * 0.05 * vy
			var hw: float = maxf(0.03, sin(pow(vy, 0.68) * PI) * 0.42 * (1.0 - vy * 0.28))
			for x: int in range(cell):
				var ux: float = (float(x) / float(cell - 1)) - 0.5 - sway
				var rad: float = absf(ux) / hw
				var shape: float = clampf(1.0 - rad * rad, 0.0, 1.0) * (0.85 + 0.15 * sin(ux * 18.0 + vy * 12.0 - ph * 2.0))
				shape *= smoothstep(0.0, 0.18, vy) * smoothstep(1.0, 0.72, vy)
				var core: float = clampf((1.0 - rad * 1.35) * smoothstep(0.08, 0.55, vy) * (1.0 - smoothstep(0.55, 0.92, vy)), 0.0, 1.0)
				img.set_pixel(fx + x, fy + y, Color(1.0, lerpf(0.32, 0.92, core), lerpf(0.05, 0.46, core), clampf(pow(shape, 1.25), 0.0, 1.0)))
	var sm := ShaderMaterial.new(); sm.shader = load("res://shaders/keep_fire_flipbook.gdshader") as Shader
	sm.set_shader_parameter("flipbook_tex", ImageTexture.create_from_image(img))
	sm.set_shader_parameter("h_frames", 4); sm.set_shader_parameter("v_frames", 4)
	sm.set_shader_parameter("anim_fps", 16.0); sm.set_shader_parameter("intensity", 1.55)
	return sm

static func create_soft_ember_texture() -> GradientTexture2D:
	var grad := Gradient.new(); grad.offsets = PackedFloat32Array([0.0, 0.42, 1.0])
	grad.colors = PackedColorArray([Color(1.0, 0.94, 0.78, 1.0), Color(1.0, 0.52, 0.12, 0.65), Color(0.6, 0.12, 0.02, 0.0)])
	var tex := GradientTexture2D.new(); tex.gradient = grad; tex.fill = GradientTexture2D.FILL_RADIAL
	tex.fill_from = Vector2(0.5, 0.5); tex.fill_to = Vector2(0.5, 0.0); tex.width = 24; tex.height = 24
	return tex

static func make_fire_flipbook_assembly(pos: Vector3, scale_mult: float, count: int, fire_mat: ShaderMaterial, ember_tex: GradientTexture2D, with_sparks: bool = true, spread_x: float = 0.0) -> Node3D:
	var root := Node3D.new(); root.position = pos
	var flame := GPUParticles3D.new(); flame.amount = count; flame.lifetime = 0.68
	var pmat := ParticleProcessMaterial.new()
	if spread_x > 0.01:
		pmat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX; pmat.emission_box_extents = Vector3(spread_x, 0.06, 0.14)
	else:
		pmat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_RING
		pmat.emission_ring_radius = 0.07 * scale_mult; pmat.emission_ring_inner_radius = 0.0; pmat.emission_ring_height = 0.03
	pmat.direction = Vector3(0.0, 1.0, 0.0); pmat.spread = 8.0
	pmat.initial_velocity_min = 0.36 * scale_mult; pmat.initial_velocity_max = 0.88 * scale_mult
	pmat.gravity = Vector3(0.0, 0.32, 0.0); pmat.scale_min = 0.62 * scale_mult; pmat.scale_max = 1.05 * scale_mult
	var sc := Curve.new(); sc.add_point(Vector2(0.0, 0.78)); sc.add_point(Vector2(0.35, 1.0)); sc.add_point(Vector2(1.0, 0.20))
	var sc_tex := CurveTexture.new(); sc_tex.curve = sc; pmat.scale_curve = sc_tex
	var cg := Gradient.new(); cg.offsets = PackedFloat32Array([0.0, 0.45, 0.82, 1.0])
	cg.colors = PackedColorArray([Color(1.0, 0.86, 0.44, 0.86), Color(0.98, 0.44, 0.09, 0.68), Color(0.60, 0.14, 0.03, 0.26), Color(0.18, 0.04, 0.01, 0.0)])
	var cr := GradientTexture1D.new(); cr.gradient = cg; pmat.color_ramp = cr
	flame.process_material = pmat
	var q := QuadMesh.new(); q.size = Vector2(0.24, 0.46); q.material = fire_mat
	flame.draw_pass_1 = q; root.add_child(flame)
	if with_sparks:
		var sparks := GPUParticles3D.new(); sparks.amount = maxi(8, count / 2); sparks.lifetime = 1.35
		var smat := ParticleProcessMaterial.new(); smat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
		smat.emission_sphere_radius = 0.10 * scale_mult; smat.direction = Vector3(0.0, 1.0, 0.0); smat.spread = 24.0
		smat.initial_velocity_min = 0.65 * scale_mult; smat.initial_velocity_max = 1.40 * scale_mult; smat.gravity = Vector3(0.05, 0.18, 0.02)
		var eg := Gradient.new(); eg.offsets = PackedFloat32Array([0.0, 0.55, 1.0])
		eg.colors = PackedColorArray([Color(1.0, 0.82, 0.34, 0.94), Color(1.0, 0.40, 0.07, 0.68), Color(0.50, 0.10, 0.02, 0.0)])
		var er := GradientTexture1D.new(); er.gradient = eg; smat.color_ramp = er; sparks.process_material = smat
		var eq := QuadMesh.new(); eq.size = Vector2(0.026, 0.026)
		var emat := StandardMaterial3D.new(); emat.albedo_texture = ember_tex; emat.vertex_color_use_as_albedo = true
		emat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; emat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
		emat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED; emat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		emat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED; eq.material = emat; sparks.draw_pass_1 = eq; root.add_child(sparks)
	return root

static func make_hall_dust_motes() -> GPUParticles3D:
	var gp := GPUParticles3D.new(); gp.name = "HallDustMotes3D"
	gp.position = Vector3(-7.4, 3.6, -2.0); gp.amount = 36; gp.lifetime = 9.0
	var pm := ParticleProcessMaterial.new(); pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	pm.emission_box_extents = Vector3(2.2, 2.4, 7.2); pm.direction = Vector3(0.15, -0.05, 0.04); pm.spread = 35.0
	pm.initial_velocity_min = 0.03; pm.initial_velocity_max = 0.09; pm.gravity = Vector3(0.0, -0.01, 0.0)
	pm.scale_min = 0.012; pm.scale_max = 0.026; gp.process_material = pm
	var q := QuadMesh.new(); q.size = Vector2(0.045, 0.045)
	var fg := Gradient.new(); fg.offsets = PackedFloat32Array([0.0, 0.5, 1.0])
	fg.colors = PackedColorArray([Color(1.0, 0.90, 0.72, 0.14), Color(0.95, 0.85, 0.65, 0.06), Color(1, 1, 1, 0.0)])
	var ft := GradientTexture2D.new(); ft.gradient = fg; ft.fill = GradientTexture2D.FILL_RADIAL
	ft.fill_from = Vector2(0.5, 0.5); ft.fill_to = Vector2(0.5, 0.0); ft.width = 16; ft.height = 16
	var qm := StandardMaterial3D.new(); qm.albedo_texture = ft; qm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	qm.blend_mode = BaseMaterial3D.BLEND_MODE_MIX; qm.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	qm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; qm.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	q.material = qm; gp.draw_pass_1 = q
	return gp

static func build_gothic_dawn_windows(parent: Node3D, frame_mat: Material, add_slab: Callable, window_spots: Array[SpotLight3D], window_shaft_mats: Array[StandardMaterial3D]) -> void:
	var glass_mat := StandardMaterial3D.new(); glass_mat.albedo_color = Color(0.48, 0.62, 0.80)
	glass_mat.emission_enabled = true; glass_mat.emission = Color(0.46, 0.60, 0.78) * 0.78; glass_mat.roughness = 0.24
	var lead_mat := StandardMaterial3D.new(); lead_mat.albedo_color = Color(0.14, 0.14, 0.16); lead_mat.metallic = 0.65; lead_mat.roughness = 0.45
	var b_w: int = 32; var b_h: int = 64
	var bimg: Image = Image.create(b_w, b_h, false, Image.FORMAT_RGBA8)
	for by: int in range(b_h):
		var vy: float = float(by) / float(b_h - 1); var vf: float = smoothstep(0.0, 0.22, vy) * smoothstep(1.0, 0.28, vy)
		for bx: int in range(b_w):
			var ux: float = absf((float(bx) / float(b_w - 1)) - 0.5) * 2.0
			bimg.set_pixel(bx, by, Color(1.0, 1.0, 1.0, vf * pow(clampf(1.0 - ux, 0.0, 1.0), 2.2) * 0.068))
	var btex := ImageTexture.create_from_image(bimg)
	for wz: float in [-6.8, 0.0, 6.8]:
		add_slab.call(Vector3(-10.92, 5.0, wz), Vector3(0.12, 5.2, 2.0), glass_mat)
		add_slab.call(Vector3(-10.76, 5.0, wz - 1.12), Vector3(0.38, 5.5, 0.28), frame_mat)
		add_slab.call(Vector3(-10.76, 5.0, wz + 1.12), Vector3(0.38, 5.5, 0.28), frame_mat)
		add_slab.call(Vector3(-10.76, 7.68, wz), Vector3(0.38, 0.36, 2.52), frame_mat)
		add_slab.call(Vector3(-10.82, 5.0, wz), Vector3(0.16, 5.3, 0.14), frame_mat)
		add_slab.call(Vector3(-10.82, 5.0, wz - 0.52), Vector3(0.10, 5.2, 0.06), lead_mat)
		add_slab.call(Vector3(-10.82, 5.0, wz + 0.52), Vector3(0.10, 5.2, 0.06), lead_mat)
		for my: float in [3.1, 4.1, 5.1, 6.1, 7.0]:
			add_slab.call(Vector3(-10.82, my, wz), Vector3(0.12, 0.09, 2.08), frame_mat if (my == 4.1 or my == 6.1) else lead_mat)
		add_slab.call(Vector3(-10.80, 2.35, wz), Vector3(0.36, 0.30, 2.52), frame_mat)
		var spot := SpotLight3D.new(); spot.light_color = Color(0.62, 0.78, 1.0); spot.light_energy = 3.6
		spot.light_volumetric_fog_energy = 2.4; spot.spot_range = 19.0; spot.spot_angle = 36.0; spot.spot_attenuation = 0.85
		spot.position = Vector3(-10.2, 6.2, wz); spot.look_at_from_position(Vector3(-10.2, 6.2, wz), Vector3(-1.8, 0.0, wz), Vector3.UP)
		parent.add_child(spot); window_spots.append(spot)
		var shaft := MeshInstance3D.new(); var sm_q := QuadMesh.new(); sm_q.size = Vector2(2.6, 8.2); shaft.mesh = sm_q
		var bmat := StandardMaterial3D.new(); bmat.albedo_texture = btex; bmat.albedo_color = Color(0.64, 0.80, 0.98, 0.90)
		bmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; bmat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
		bmat.cull_mode = BaseMaterial3D.CULL_DISABLED; bmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		bmat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
		shaft.material_override = bmat; shaft.position = Vector3(-7.4, 3.2, wz); shaft.rotation_degrees = Vector3(0.0, 0.0, 42.0)
		shaft.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; parent.add_child(shaft); window_shaft_mats.append(bmat)
