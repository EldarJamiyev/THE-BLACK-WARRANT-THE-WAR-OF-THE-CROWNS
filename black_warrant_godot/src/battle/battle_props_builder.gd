class_name BattlePropsBuilder
extends RefCounted
## BattlePropsBuilder — MultiMesh Conifers, Riverbank Boulders, Grass/Reeds, Snow Flurries,
## Artist-Sculpted Field Props, War Standards & Tapered Brazier Flame/Ember Particles.

const BiomeBuilder := preload("res://src/battle/battle_biome_builder.gd")

static func _load_pine_lod_mesh() -> Mesh:
	var inst: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/black-pine-lod.glb")
	if inst == null:
		return null
	var found: Mesh = null
	var stack: Array[Node] = [inst]
	while not stack.is_empty():
		var cur: Node = stack.pop_back() as Node
		if cur is MeshInstance3D and (cur as MeshInstance3D).mesh != null:
			found = (cur as MeshInstance3D).mesh.duplicate() as Mesh
			break
		for c: Node in cur.get_children():
			stack.append(c)
	inst.free()
	if found != null:
		for s_i: int in range(found.get_surface_count()):
			var smat: Material = found.surface_get_material(s_i)
			if smat is BaseMaterial3D:
				var bm: BaseMaterial3D = smat.duplicate() as BaseMaterial3D
				bm.cull_mode = BaseMaterial3D.CULL_DISABLED
				bm.roughness = maxf(0.84, bm.roughness)
				bm.backlight_enabled = true; bm.backlight = Color(0.20, 0.28, 0.15)
				if bm.albedo_texture != null:
					bm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
					bm.alpha_scissor_threshold = 0.38
				found.surface_set_material(s_i, bm)
	return found

static func build_forest_and_boulders(battle: Node3D) -> MultiMeshInstance3D:
	var pine_mesh: Mesh = _load_pine_lod_mesh()
	var use_glb: bool = pine_mesh != null
	if not use_glb:
		var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
		DestructibleFortification.append_beveled_block(st, Vector3(1.2, 5.2, 1.2), Transform3D(Basis.IDENTITY, Vector3(0, 2.6, 0)), 0.12)
		st.generate_normals(); pine_mesh = st.commit()
	var rng := RandomNumberGenerator.new(); rng.seed = 407719
	var xfs: Array[Transform3D] = []
	for _i: int in range(520):
		if xfs.size() >= 175: break
		var px: float = rng.randf_range(-78.0, 78.0); var pz: float = rng.randf_range(-68.0, 68.0)
		if absf(pz - BiomeBuilder.river_center_z(px)) < 12.2 or (absf(px) < 14.5 and absf(pz) < 18.0): continue
		var sc: float = rng.randf_range(6.8, 11.4) if use_glb else 1.0
		var sv := Vector3(sc * 1.44, sc * 0.92, sc * 1.44) if use_glb else Vector3.ONE
		xfs.append(Transform3D(Basis(Vector3.UP, rng.randf_range(0.0, TAU)).scaled(sv), Vector3(px, BiomeBuilder.gorge_height(px, pz) - 0.35, pz)))
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = pine_mesh; mm.instance_count = xfs.size()
	for i: int in range(xfs.size()): mm.set_instance_transform(i, xfs[i])
	var mmi := MultiMeshInstance3D.new(); mmi.name = "BattleConifers3D"; mmi.multimesh = mm
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; battle.add_child(mmi)

	var rock_mesh: Mesh = null
	var b_tmp: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/props/river_boulder_lod.glb")
	if b_tmp != null:
		var stk: Array[Node] = [b_tmp]
		while not stk.is_empty():
			var c: Node = stk.pop_back() as Node
			if c is MeshInstance3D and (c as MeshInstance3D).mesh != null:
				rock_mesh = (c as MeshInstance3D).mesh.duplicate() as Mesh; break
			for ch: Node in c.get_children(): stk.append(ch)
		b_tmp.free()
	if rock_mesh == null:
		rock_mesh = DestructibleFortification.build_boulder_mesh(0.72)
	var b_xfs: Array[Transform3D] = []
	for _k: int in range(180):
		if b_xfs.size() >= 48: break
		var bx: float = rng.randf_range(-42.0, 42.0)
		if absf(bx) < 6.2: continue
		var side_s: float = -1.0 if (rng.randf() < 0.5) else 1.0
		var bz: float = BiomeBuilder.river_center_z(bx) + side_s * rng.randf_range(5.4, 9.6)
		b_xfs.append(Transform3D(Basis(Vector3.UP, rng.randf_range(0.0, TAU)).scaled(Vector3(rng.randf_range(0.7, 1.8), rng.randf_range(0.45, 1.1), rng.randf_range(0.7, 1.6))), Vector3(bx, BiomeBuilder.gorge_height(bx, bz) - 0.18, bz)))
	var bmm := MultiMesh.new(); bmm.transform_format = MultiMesh.TRANSFORM_3D; bmm.mesh = rock_mesh; bmm.instance_count = b_xfs.size()
	for i: int in range(b_xfs.size()): bmm.set_instance_transform(i, b_xfs[i])
	var bmmi := MultiMeshInstance3D.new(); bmmi.name = "RiverBoulders3D"; bmmi.multimesh = bmm
	bmmi.material_override = Vault.make_pbr_material("granite_cliff", Color(0.54, 0.56, 0.58), Vector3(1.5, 1.5, 1.5), true, 0.90, 0.02, 1.1)
	bmmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; battle.add_child(bmmi)

	var grass_mmi: MultiMeshInstance3D = _build_grass_and_reeds(battle, rng)
	_build_snow_flurries(battle)
	return grass_mmi

static func _build_grass_and_reeds(battle: Node3D, rng: RandomNumberGenerator) -> MultiMeshInstance3D:
	var gimg: Image = Image.create(64, 64, false, Image.FORMAT_RGBA8)
	gimg.fill(Color(0, 0, 0, 0))
	var grng := RandomNumberGenerator.new(); grng.seed = 88421
	for _b: int in range(15):
		var bx0: float = grng.randf_range(10.0, 54.0); var lean: float = grng.randf_range(-16.0, 16.0)
		var bh: float = grng.randf_range(34.0, 58.0); var bw: float = grng.randf_range(2.2, 3.6); var sh: float = grng.randf_range(0.78, 1.15)
		for py_i: int in range(int(bh)):
			var frac: float = float(py_i) / maxf(1.0, bh); var cy: int = 63 - py_i
			var cx: float = bx0 + lean * (frac * frac); var hw: float = maxf(0.5, bw * (1.0 - frac * 0.88))
			var col := Color(0.16 * sh, 0.24 * sh, 0.11 * sh, 1.0).lerp(Color(0.32 * sh, 0.36 * sh, 0.18 * sh, 1.0), frac)
			for px_i: int in range(maxi(0, int(cx - hw)), mini(63, int(cx + hw) + 1)): gimg.set_pixel(px_i, cy, col)
	var gst := SurfaceTool.new(); gst.begin(Mesh.PRIMITIVE_TRIANGLES)
	for ci: int in range(3):
		var a: float = float(ci) * PI / 3.0; var dx: float = cos(a) * 0.34; var dz: float = sin(a) * 0.34
		var p0 := Vector3(-dx, 0, -dz); var p1 := Vector3(dx, 0, dz); var p2 := Vector3(dx, 0.42, dz); var p3 := Vector3(-dx, 0.42, -dz)
		gst.set_normal(Vector3.UP); gst.set_uv(Vector2(0, 1)); gst.add_vertex(p0)
		gst.set_normal(Vector3.UP); gst.set_uv(Vector2(1, 1)); gst.add_vertex(p1)
		gst.set_normal(Vector3.UP); gst.set_uv(Vector2(1, 0)); gst.add_vertex(p2)
		gst.set_normal(Vector3.UP); gst.set_uv(Vector2(0, 1)); gst.add_vertex(p0)
		gst.set_normal(Vector3.UP); gst.set_uv(Vector2(1, 0)); gst.add_vertex(p2)
		gst.set_normal(Vector3.UP); gst.set_uv(Vector2(0, 0)); gst.add_vertex(p3)
	var gmesh: ArrayMesh = gst.commit()
	var gmat := StandardMaterial3D.new()
	gmat.albedo_texture = ImageTexture.create_from_image(gimg)
	gmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR; gmat.alpha_scissor_threshold = 0.42
	gmat.roughness = 0.94; gmat.backlight_enabled = true; gmat.backlight = Color(0.22, 0.28, 0.14); gmat.cull_mode = BaseMaterial3D.CULL_DISABLED

	var gxfs: Array[Transform3D] = []
	for _g: int in range(2600):
		if gxfs.size() >= 1400: break
		var gx: float = rng.randf_range(-46.0, 46.0); var gz: float = rng.randf_range(-38.0, 38.0)
		if absf(gz - BiomeBuilder.river_center_z(gx)) < 7.8 or absf(gx) < 3.6: continue
		gxfs.append(Transform3D(Basis(Vector3.UP, rng.randf_range(0.0, TAU)).scaled(Vector3.ONE * rng.randf_range(0.65, 1.35)), Vector3(gx, BiomeBuilder.gorge_height(gx, gz) - 0.03, gz)))
	var gmm := MultiMesh.new(); gmm.transform_format = MultiMesh.TRANSFORM_3D; gmm.mesh = gmesh; gmm.instance_count = gxfs.size()
	for i: int in range(gxfs.size()): gmm.set_instance_transform(i, gxfs[i])
	var gmmi := MultiMeshInstance3D.new(); gmmi.name = "BattleGrassTufts3D"; gmmi.multimesh = gmm; gmmi.material_override = gmat
	gmmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; gmmi.visibility_range_end = 78.0
	battle.add_child(gmmi)

	var rxfs: Array[Transform3D] = []
	for _rd: int in range(620):
		if rxfs.size() >= 220: break
		var rx: float = rng.randf_range(-48.0, 48.0)
		if absf(rx) < 5.9: continue
		var rz: float = BiomeBuilder.river_center_z(rx) + (-1.0 if rng.randf() < 0.5 else 1.0) * rng.randf_range(6.4, 8.9)
		rxfs.append(Transform3D(Basis(Vector3.UP, rng.randf_range(0.0, TAU)).scaled(Vector3(rng.randf_range(1.1, 1.8), rng.randf_range(1.6, 2.7), rng.randf_range(1.1, 1.8))), Vector3(rx, BiomeBuilder.gorge_height(rx, rz) - 0.08, rz)))
	var rmm := MultiMesh.new(); rmm.transform_format = MultiMesh.TRANSFORM_3D; rmm.mesh = gmesh; rmm.instance_count = rxfs.size()
	for ri: int in range(rxfs.size()): rmm.set_instance_transform(ri, rxfs[ri])
	var rmmi := MultiMeshInstance3D.new(); rmmi.name = "RiverbankReeds3D"; rmmi.multimesh = rmm; rmmi.material_override = gmat
	rmmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; rmmi.visibility_range_end = 82.0
	battle.add_child(rmmi)
	return gmmi

static func _build_snow_flurries(battle: Node3D) -> void:
	var snow := GPUParticles3D.new(); snow.name = "BattleSnow3D"; snow.position = Vector3(0, 15, -4); snow.amount = 180; snow.lifetime = 5.0
	var sp := ParticleProcessMaterial.new()
	sp.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX; sp.emission_box_extents = Vector3(26, 1, 18)
	sp.direction = Vector3(0.35, -1.0, 0.12); sp.initial_velocity_min = 2.0; sp.initial_velocity_max = 3.2
	sp.gravity = Vector3(0.25, -0.5, 0.1); sp.scale_min = 0.022; sp.scale_max = 0.038; snow.process_material = sp
	var grad := Gradient.new(); grad.offsets = PackedFloat32Array([0.0, 0.55, 1.0])
	grad.colors = PackedColorArray([Color(1, 1, 1, 0.45), Color(0.92, 0.96, 1, 0.18), Color(1, 1, 1, 0)])
	var tex := GradientTexture2D.new(); tex.gradient = grad; tex.fill = GradientTexture2D.FILL_RADIAL; tex.fill_from = Vector2(0.5, 0.5); tex.fill_to = Vector2(0.5, 0); tex.width = 16; tex.height = 16
	var q := QuadMesh.new(); q.size = Vector2(0.036, 0.036)
	var qm := StandardMaterial3D.new(); qm.albedo_texture = tex; qm.albedo_color = Color(0.92, 0.96, 1, 0.36)
	qm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; qm.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	qm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; qm.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	q.material = qm; snow.draw_pass_1 = q; battle.add_child(snow)

static func build_banners_and_barricades(battle: Node3D, greybridge_nodes: Array[Node3D]) -> void:
	var iron_mat: StandardMaterial3D = Vault.make_pbr_material("forged_steel", Color(0.24, 0.26, 0.30), Vector3(1.5, 1.5, 1.5), true, 0.42, 0.75)
	var cape_sh: Shader = load("res://shaders/cape_cloth.gdshader") as Shader
	var no_sh := func(nr: Node) -> void:
		var stk: Array[Node] = [nr]
		while not stk.is_empty():
			var c: Node = stk.pop_back() as Node
			if c is GeometryInstance3D: (c as GeometryInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			for ch: Node in c.get_children(): stk.append(ch)
	for fspec: Array in [[Vector3(-7.4, 0, 12.2), 14.0], [Vector3(7.4, 0, 12.2), -14.0], [Vector3(-7.4, 0, -12.2), 166.0], [Vector3(7.4, 0, -12.2), -166.0]]:
		var fp: Vector3 = fspec[0] as Vector3
		if absf(fp.z - BiomeBuilder.river_center_z(fp.x)) < 10.6: continue
		var fn: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/duel/courtyard_fence.glb")
		if fn != null:
			fn.position = Vector3(fp.x, BiomeBuilder.gorge_height(fp.x, fp.z) - 0.04, fp.z); fn.rotation_degrees.y = float(fspec[1])
			no_sh.call(fn); battle.add_child(fn)
	for ps: Array in [
		["res://assets/models/props/prop_barrel/prop_barrel.gltf", Vector3(-9.6, 0.0, 10.8), 1.15, 18.0],
		["res://assets/models/props/prop_barrel/prop_barrel.gltf", Vector3(-10.5, 0.0, 11.4), 1.05, 64.0],
		["res://assets/models/props/prop_crate/prop_crate.gltf", Vector3(9.4, 0.0, 11.0), 1.25, -22.0],
		["res://assets/models/props/prop_crate/prop_crate.gltf", Vector3(-9.2, 0.0, -11.0), 1.20, 35.0],
		["res://assets_3d/props/river_boulder_lod.glb", Vector3(-8.4, -0.22, 6.4), 1.45, 42.0],
		["res://assets_3d/props/river_boulder_lod.glb", Vector3(8.8, -0.24, -6.6), 1.60, 118.0],
		["res://assets_3d/props/medieval_tent.glb", Vector3(-15.5, -0.05, 19.5), 0.95, 32.0],
		["res://assets_3d/props/medieval_tent.glb", Vector3(16.0, -0.05, -20.5), 0.95, -145.0],
		["res://assets_3d/props/camp_fire.glb", Vector3(-12.2, -0.02, 18.0), 0.85, 0.0],
		["res://assets_3d/props/medieval_cart.glb", Vector3(12.8, -0.04, 16.5), 0.92, -38.0],
		["res://assets_3d/duel/siege_ballista.glb", Vector3(-11.2, -0.04, 14.5), 0.88, 12.0]
	]:
		var pn: Node3D = WeaponSocketRig.load_glb_instance(str(ps[0]))
		if pn != null:
			var pv: Vector3 = ps[1] as Vector3
			pn.position = Vector3(pv.x, BiomeBuilder.gorge_height(pv.x, pv.z) + pv.y, pv.z)
			pn.scale = Vector3.ONE * float(ps[2]); pn.rotation_degrees.y = float(ps[3])
			no_sh.call(pn); battle.add_child(pn)
	var wool_n: Texture2D = Vault.load_pbr_tex("wool_fabric", "normal"); var wool_r: Texture2D = Vault.load_pbr_tex("wool_fabric", "roughness")
	var pole_st := SurfaceTool.new(); pole_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	DestructibleFortification.append_beveled_block(pole_st, Vector3(0.09, 4.7, 0.09), Transform3D.IDENTITY, 0.78)
	pole_st.generate_normals(); var pole_mesh: ArrayMesh = pole_st.commit()
	for spec: Array in [
		[Vector3(-5.9, 0.0, 11.2), Color(0.09, 0.09, 0.11), Color(0.46, 0.11, 0.12), 4.8],
		[Vector3(5.9, 0.0, 11.2), Color(0.44, 0.10, 0.11), Color(0.12, 0.10, 0.10), 4.6],
		[Vector3(-5.9, 0.0, -11.2), Color(0.48, 0.10, 0.10), Color(0.20, 0.06, 0.06), 4.8],
		[Vector3(5.9, 0.0, -11.2), Color(0.48, 0.10, 0.10), Color(0.20, 0.06, 0.06), 4.5]
	]:
		var bp_r: Vector3 = spec[0] as Vector3; var bp := Vector3(bp_r.x, BiomeBuilder.gorge_height(bp_r.x, bp_r.z), bp_r.z); var ph: float = float(spec[3])
		var pole := MeshInstance3D.new(); pole.name = "FieldWarBannerPole"; pole.mesh = pole_mesh; pole.material_override = iron_mat
		pole.position = bp + Vector3(0, ph * 0.5, 0); battle.add_child(pole); greybridge_nodes.append(pole)
		var cloth := MeshInstance3D.new(); cloth.name = "FieldWarBannerCloth"
		var cm := PlaneMesh.new(); cm.size = Vector2(0.92, 1.92); cm.subdivide_width = 8; cm.subdivide_depth = 12; cloth.mesh = cm
		if cape_sh != null:
			var cmat := ShaderMaterial.new(); cmat.shader = cape_sh
			cmat.set_shader_parameter("cloth_color", spec[1] as Color); cmat.set_shader_parameter("trim_color", spec[2] as Color)
			cmat.set_shader_parameter("wind_strength", 0.11); cmat.set_shader_parameter("wind_speed", 3.0); cmat.set_shader_parameter("move_sway", 0.42)
			if wool_n != null and wool_r != null:
				cmat.set_shader_parameter("fabric_normal", wool_n); cmat.set_shader_parameter("fabric_rough", wool_r); cmat.set_shader_parameter("use_fabric_maps", true)
			cloth.material_override = cmat
		cloth.rotation_degrees = Vector3(90, 90, 0); cloth.position = bp + Vector3(0, ph - 1.05, 0.46 if bp.z > 0.0 else -0.46)
		battle.add_child(cloth); greybridge_nodes.append(cloth)

static func make_brazier_flame(pos: Vector3) -> Node3D:
	var root := Node3D.new(); root.position = pos
	var img: Image = Image.create(32, 48, false, Image.FORMAT_RGBA8)
	for y: int in range(48):
		var vy: float = float(y) / 47.0; var hw: float = maxf(0.03, clampf(sin(pow(vy, 0.72) * PI), 0, 1) * 0.40 * (0.35 + 0.65 * vy))
		for x: int in range(32):
			var rad: float = absf((float(x) / 31.0) - 0.5) / hw
			var sh: float = clampf(1.0 - rad * rad, 0, 1) * smoothstep(0.02, 0.22, vy) * smoothstep(1.0, 0.78, vy)
			var core: float = clampf((1.0 - rad * 1.45) * smoothstep(0.35, 0.85, vy), 0, 1)
			img.set_pixel(x, y, Color(1.0, lerpf(0.36, 0.90, core), lerpf(0.06, 0.42, core), pow(sh, 1.35)))
	var fl := GPUParticles3D.new(); fl.name = "FlameCore"; fl.amount = 24; fl.lifetime = 0.56
	var pm := ParticleProcessMaterial.new(); pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_RING; pm.emission_ring_radius = 0.065
	pm.direction = Vector3(0.08, 1.0, 0.0); pm.spread = 8.0; pm.initial_velocity_min = 0.42; pm.initial_velocity_max = 0.92; pm.gravity = Vector3(0.16, 0.35, 0)
	fl.process_material = pm
	var q := QuadMesh.new(); q.size = Vector2(0.15, 0.34)
	var qm := StandardMaterial3D.new(); qm.albedo_texture = ImageTexture.create_from_image(img); qm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	qm.billboard_mode = BaseMaterial3D.BILLBOARD_FIXED_Y; qm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; qm.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	q.material = qm; fl.draw_pass_1 = q; root.add_child(fl)
	return root
