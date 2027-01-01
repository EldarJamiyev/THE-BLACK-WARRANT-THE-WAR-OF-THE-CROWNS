class_name BattleBiomeBuilder
extends RefCounted
## BattleBiomeBuilder — Greybridge Gorge Terrain, Alpine Horizon Ridge, River Shader,
## Wide Cobbled Arch Bridge, Collision/NavMesh, Extra Biomes (Forest/Steppe) & Move Flag.

static func river_center_z(wx: float) -> float:
	var bend: float = sin(wx * 0.042) * 3.6 + sin(wx * 0.088) * 1.25
	return bend * smoothstep(5.0, 16.0, absf(wx))

static func gorge_height(x: float, z: float) -> float:
	var dist_river: float = absf(z - river_center_z(x))
	var bridge_flat: float = 1.0 - smoothstep(3.0, 9.5, absf(x))
	var gorge_carve: float = (1.0 - smoothstep(4.2, 8.8, dist_river)) * -1.85
	var bank_ridge: float = smoothstep(14.0, 48.0, dist_river) * (4.2 + sin(x * 0.08 + z * 0.06) * 2.4)
	var hills: float = (sin(x * 0.065) * cos(z * 0.075) + 0.5 * sin(x * 0.14 - z * 0.11)) * 1.45 * smoothstep(12.0, 32.0, Vector2(x, z).length())
	return gorge_carve + (bank_ridge + hills) * (1.0 - bridge_flat * 0.82)

static func compute_smooth_arch_y(wz: float, bridge_z_max: float = 9.6) -> float:
	var u: float = clampf(absf(wz) / maxf(1.0, bridge_z_max), 0.0, 1.0)
	return lerpf(1.42, 0.04, smoothstep(0.0, 1.0, u))

static func build_sculpted_gorge_terrain(battle: Node3D, arena_bodies: Array[StaticBody3D]) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var grid_n: int = 84
	var span_x: float = 190.0; var span_z: float = 170.0
	var dx: float = span_x / float(grid_n); var dz: float = span_z / float(grid_n)
	var verts: Array[Vector3] = []; var cols: Array[Color] = []; var uvs: Array[Vector2] = []
	var total: int = (grid_n + 1) * (grid_n + 1)
	verts.resize(total); cols.resize(total); uvs.resize(total)
	for iz: int in range(grid_n + 1):
		for ix: int in range(grid_n + 1):
			var wx: float = -span_x * 0.5 + float(ix) * dx
			var wz: float = -span_z * 0.5 + float(iz) * dz
			var wy: float = gorge_height(wx, wz)
			var idx: int = iz * (grid_n + 1) + ix
			verts[idx] = Vector3(wx, wy, wz); uvs[idx] = Vector2(wx * 0.12, wz * 0.12)
			var dr: float = absf(wz - river_center_z(wx))
			var road_mask: float = (1.0 - smoothstep(3.6, 6.2, absf(wx))) * smoothstep(7.2, 10.6, dr)
			var col: Color = Color(0.22, 0.28, 0.19).lerp(Color(0.17, 0.22, 0.15), 0.5 + 0.5 * sin(wx * 0.19 + wz * 0.15))
			col = col.lerp(Color(0.28, 0.30, 0.32) * 0.84, 1.0 - smoothstep(5.5, 10.6, dr))
			col = col.lerp(Color(0.16, 0.15, 0.14), (1.0 - smoothstep(4.2, 8.2, dr)) * 0.72)
			col = col.lerp(Color(0.32, 0.30, 0.27), road_mask * 0.85)
			cols[idx] = col.lerp(Color(0.76, 0.81, 0.87), smoothstep(3.8, 7.6, wy) * 0.72)
	for iz: int in range(grid_n):
		for ix: int in range(grid_n):
			var i00: int = iz * (grid_n + 1) + ix; var i10: int = i00 + 1
			var i01: int = i00 + (grid_n + 1); var i11: int = i01 + 1
			for vi: int in [i00, i10, i11, i00, i11, i01]:
				st.set_color(cols[vi]); st.set_uv(uvs[vi]); st.add_vertex(verts[vi])
	st.generate_normals()
	var terrain_mesh: ArrayMesh = st.commit()
	var mi := MeshInstance3D.new()
	mi.name = "SculptedGorgeTerrain3D"; mi.mesh = terrain_mesh
	var tsh: Shader = load("res://shaders/battle_terrain.gdshader") as Shader
	if tsh != null:
		var sm := ShaderMaterial.new(); sm.shader = tsh
		var g_n: Texture2D = Vault.load_pbr_tex("meadow_grass", "normal")
		var s_n: Texture2D = Vault.load_pbr_tex("granite_cliff", "normal")
		var sn_n: Texture2D = Vault.load_pbr_tex("alpine_snow", "normal")
		if g_n != null: sm.set_shader_parameter("grass_normal", g_n)
		if s_n != null: sm.set_shader_parameter("stone_normal", s_n)
		if sn_n != null: sm.set_shader_parameter("snow_normal", sn_n)
		if g_n != null or s_n != null: sm.set_shader_parameter("use_pbr_normals", true)
		mi.material_override = sm
	battle.add_child(mi)

	var t_body := StaticBody3D.new()
	t_body.name = "GorgeTerrainCollider3D"; t_body.collision_layer = 1
	var t_col := CollisionShape3D.new()
	var t_shape := ConcavePolygonShape3D.new()
	t_shape.set_faces(terrain_mesh.get_faces())
	t_col.shape = t_shape; t_body.add_child(t_col)
	battle.add_child(t_body); arena_bodies.append(t_body); t_body.collision_layer = 0

	var wb_body := StaticBody3D.new()
	wb_body.name = "RiverDeepWaterBarriers3D"; wb_body.collision_layer = 1
	for side_s: float in [-1.0, 1.0]:
		var wcs := CollisionShape3D.new(); var wbs := BoxShape3D.new()
		wbs.size = Vector3(64.0, 4.0, 7.6); wcs.shape = wbs
		wcs.position = Vector3(side_s * 37.0, 1.0, river_center_z(side_s * 24.0))
		wb_body.add_child(wcs)
	battle.add_child(wb_body); arena_bodies.append(wb_body); wb_body.collision_layer = 0

static func build_horizon_and_river(battle: Node3D) -> ShaderMaterial:
	var ridge_st := SurfaceTool.new()
	ridge_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var r_rings: int = 72
	for i: int in range(r_rings):
		var a0: float = float(i) * TAU / float(r_rings); var a1: float = float(i + 1) * TAU / float(r_rings)
		var h0: float = 18.0 + absf(sin(a0 * 5.0 + 0.7)) * 18.0 + absf(cos(a0 * 11.0 - 0.4)) * 9.0 + sin(a0 * 19.0) * 3.5
		var h1: float = 18.0 + absf(sin(a1 * 5.0 + 0.7)) * 18.0 + absf(cos(a1 * 11.0 - 0.4)) * 9.0 + sin(a1 * 19.0) * 3.5
		var pi0 := Vector3(cos(a0) * 82.0, -2.0, sin(a0) * 82.0); var pi1 := Vector3(cos(a1) * 82.0, -2.0, sin(a1) * 82.0)
		var pk0 := Vector3(cos(a0) * 106.0, h0, sin(a0) * 106.0); var pk1 := Vector3(cos(a1) * 106.0, h1, sin(a1) * 106.0)
		var po0 := Vector3(cos(a0) * 136.0, -4.0, sin(a0) * 136.0); var po1 := Vector3(cos(a1) * 136.0, -4.0, sin(a1) * 136.0)
		var cb := Color(0.32, 0.35, 0.39)
		var c0: Color = Color(0.45, 0.48, 0.53).lerp(Color(0.66, 0.70, 0.75), smoothstep(30.0, 42.0, h0))
		var c1: Color = Color(0.45, 0.48, 0.53).lerp(Color(0.66, 0.70, 0.75), smoothstep(30.0, 42.0, h1))
		ridge_st.set_color(cb); ridge_st.add_vertex(pi0); ridge_st.set_color(c0); ridge_st.add_vertex(pk0); ridge_st.set_color(c1); ridge_st.add_vertex(pk1)
		ridge_st.set_color(cb); ridge_st.add_vertex(pi0); ridge_st.set_color(c1); ridge_st.add_vertex(pk1); ridge_st.set_color(cb); ridge_st.add_vertex(pi1)
		ridge_st.set_color(c0); ridge_st.add_vertex(pk0); ridge_st.set_color(cb); ridge_st.add_vertex(po0); ridge_st.set_color(cb); ridge_st.add_vertex(po1)
		ridge_st.set_color(c0); ridge_st.add_vertex(pk0); ridge_st.set_color(cb); ridge_st.add_vertex(po1); ridge_st.set_color(c1); ridge_st.add_vertex(pk1)
	ridge_st.generate_normals()
	var ridge_mi := MeshInstance3D.new()
	ridge_mi.name = "AlpineHorizonRidge3D"; ridge_mi.mesh = ridge_st.commit()
	var rmat: StandardMaterial3D = Vault.make_pbr_material("granite_cliff", Color(0.48, 0.50, 0.54), Vector3(0.038, 0.038, 0.038), true, 0.94, 0.02, 1.15)
	rmat.vertex_color_use_as_albedo = true; rmat.cull_mode = BaseMaterial3D.CULL_DISABLED
	ridge_mi.material_override = rmat; ridge_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	battle.add_child(ridge_mi)

	var river := MeshInstance3D.new()
	river.name = "CurvedGorgeRiver3D"
	var rst := SurfaceTool.new(); rst.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i: int in range(72):
		var u0: float = float(i) / 72.0; var u1: float = float(i + 1) / 72.0
		var x0: float = lerpf(-105.0, 105.0, u0); var x1: float = lerpf(-105.0, 105.0, u1)
		var zc0: float = river_center_z(x0); var zc1: float = river_center_z(x1)
		var w0: float = 9.2 + sin(x0 * 0.07) * 1.4; var w1: float = 9.2 + sin(x1 * 0.07) * 1.4
		var p00 := Vector3(x0, -0.58, zc0 - w0); var p10 := Vector3(x1, -0.58, zc1 - w1)
		var p11 := Vector3(x1, -0.58, zc1 + w1); var p01 := Vector3(x0, -0.58, zc0 + w0)
		rst.set_normal(Vector3.UP); rst.set_uv(Vector2(u0, 0)); rst.add_vertex(p00)
		rst.set_normal(Vector3.UP); rst.set_uv(Vector2(u1, 0)); rst.add_vertex(p10)
		rst.set_normal(Vector3.UP); rst.set_uv(Vector2(u1, 1)); rst.add_vertex(p11)
		rst.set_normal(Vector3.UP); rst.set_uv(Vector2(u0, 0)); rst.add_vertex(p00)
		rst.set_normal(Vector3.UP); rst.set_uv(Vector2(u1, 1)); rst.add_vertex(p11)
		rst.set_normal(Vector3.UP); rst.set_uv(Vector2(u0, 1)); rst.add_vertex(p01)
	river.mesh = rst.commit()
	var rsh := ShaderMaterial.new(); rsh.shader = load("res://shaders/gorge_river.gdshader")
	var wn1: Texture2D = Vault.load_pbr_tex("alpine_snow", "normal")
	var wn2: Texture2D = Vault.load_pbr_tex("granite_cliff", "normal")
	if wn1 != null and wn2 != null:
		rsh.set_shader_parameter("normal_a", wn1); rsh.set_shader_parameter("normal_b", wn2)
		rsh.set_shader_parameter("use_normal_maps", true)
	river.material_override = rsh
	battle.add_child(river)
	return rsh

static func build_wide_cobbled_arch_bridge(battle: Node3D, z_min: float, z_max: float, half_w: float) -> Node3D:
	var root_b := Node3D.new(); root_b.name = "GreybridgeCrossingGLB"
	var cobble_mat: StandardMaterial3D = Vault.make_pbr_material("slate_floor", Color(0.58, 0.57, 0.55), Vector3(0.55, 0.55, 0.55), true, 0.88, 0.04, 1.0)
	var wall_mat: StandardMaterial3D = Vault.make_pbr_material("castle_stone", Color(0.56, 0.55, 0.53), Vector3(0.42, 0.42, 0.42), true, 0.90, 0.02, 1.0)
	var coping_mat: StandardMaterial3D = Vault.make_pbr_material("granite_cliff", Color(0.62, 0.61, 0.59), Vector3(0.45, 0.45, 0.45), true, 0.86, 0.02, 0.9)
	var deck_st := SurfaceTool.new(); deck_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var stone_st := SurfaceTool.new(); stone_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var cope_st := SurfaceTool.new(); cope_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var add_q := func(st_t: SurfaceTool, a: Vector3, b: Vector3, c: Vector3, d: Vector3, nrm: Vector3) -> void:
		st_t.set_normal(nrm); st_t.set_uv(Vector2(a.x * 0.28, a.z * 0.28)); st_t.add_vertex(a)
		st_t.set_normal(nrm); st_t.set_uv(Vector2(b.x * 0.28, b.z * 0.28)); st_t.add_vertex(b)
		st_t.set_normal(nrm); st_t.set_uv(Vector2(c.x * 0.28, c.z * 0.28)); st_t.add_vertex(c)
		st_t.set_normal(nrm); st_t.set_uv(Vector2(a.x * 0.28, a.z * 0.28)); st_t.add_vertex(a)
		st_t.set_normal(nrm); st_t.set_uv(Vector2(c.x * 0.28, c.z * 0.28)); st_t.add_vertex(c)
		st_t.set_normal(nrm); st_t.set_uv(Vector2(d.x * 0.28, d.z * 0.28)); st_t.add_vertex(d)
	for i: int in range(20):
		var z0: float = lerpf(z_min - 1.4, z_max + 1.4, float(i) / 20.0)
		var z1: float = lerpf(z_min - 1.4, z_max + 1.4, float(i + 1) / 20.0)
		var y0: float = compute_smooth_arch_y(z0, z_max); var y1: float = compute_smooth_arch_y(z1, z_max)
		add_q.call(deck_st, Vector3(-half_w, y0, z0), Vector3(half_w, y0, z0), Vector3(half_w, y1, z1), Vector3(-half_w, y1, z1), Vector3(0.0, z1 - z0, -(y1 - y0)).normalized())
		var b0: float = lerpf(0.28, -2.4, smoothstep(0.0, 1.0, clampf(absf(z0) / 5.4, 0.0, 1.0)))
		var b1: float = lerpf(0.28, -2.4, smoothstep(0.0, 1.0, clampf(absf(z1) / 5.4, 0.0, 1.0)))
		for sgn: float in [-1.0, 1.0]:
			var xi: float = sgn * half_w; var xo: float = sgn * (half_w + 0.56)
			if sgn > 0.0:
				add_q.call(stone_st, Vector3(xi, y0, z0), Vector3(xi, y0 + 1.12, z0), Vector3(xi, y1 + 1.12, z1), Vector3(xi, y1, z1), Vector3.LEFT)
				add_q.call(stone_st, Vector3(xo, b0, z0), Vector3(xo, b1, z1), Vector3(xo, y1 + 1.12, z1), Vector3(xo, y0 + 1.12, z0), Vector3.RIGHT)
				add_q.call(cope_st, Vector3(xi, y0 + 1.12, z0), Vector3(xo, y0 + 1.12, z0), Vector3(xo, y1 + 1.12, z1), Vector3(xi, y1 + 1.12, z1), Vector3.UP)
			else:
				add_q.call(stone_st, Vector3(xi, y0, z0), Vector3(xi, y1, z1), Vector3(xi, y1 + 1.12, z1), Vector3(xi, y0 + 1.12, z0), Vector3.RIGHT)
				add_q.call(stone_st, Vector3(xo, b0, z0), Vector3(xo, y0 + 1.12, z0), Vector3(xo, y1 + 1.12, z1), Vector3(xo, b1, z1), Vector3.LEFT)
				add_q.call(cope_st, Vector3(xo, y0 + 1.12, z0), Vector3(xi, y0 + 1.12, z0), Vector3(xi, y1 + 1.12, z1), Vector3(xo, y1 + 1.12, z1), Vector3.UP)
	var dmi := MeshInstance3D.new(); dmi.name = "GreybridgeCobbleDeck3D"; dmi.mesh = deck_st.commit(); dmi.material_override = cobble_mat; root_b.add_child(dmi)
	var smi := MeshInstance3D.new(); smi.name = "GreybridgeParapets3D"; smi.mesh = stone_st.commit(); smi.material_override = wall_mat; root_b.add_child(smi)
	var cmi := MeshInstance3D.new(); cmi.name = "GreybridgeCoping3D"; cmi.mesh = cope_st.commit(); cmi.material_override = coping_mat; root_b.add_child(cmi)
	var pst := SurfaceTool.new(); pst.begin(Mesh.PRIMITIVE_TRIANGLES)
	DestructibleFortification.append_beveled_block(pst, Vector3(0.88, 1.55, 0.88), Transform3D.IDENTITY, 0.92)
	pst.generate_normals(); var pmesh: ArrayMesh = pst.commit()
	for bp_z: float in [z_min - 1.0, z_max + 1.0]:
		var by_c: float = compute_smooth_arch_y(bp_z, z_max)
		for sgn_b: float in [-1.0, 1.0]:
			var post := MeshInstance3D.new(); post.mesh = pmesh; post.material_override = coping_mat
			post.position = Vector3(sgn_b * (half_w + 0.30), by_c + 0.72, bp_z); root_b.add_child(post)
	battle.add_child(root_b)
	return root_b

static func build_bridge_collision_and_navmesh(battle: Node3D, arena_bodies: Array[StaticBody3D], z_min: float, z_max: float, half_w: float) -> Dictionary:
	var profile := PackedFloat32Array(); profile.resize(17); var min_y: float = 999.0
	for i: int in range(17):
		var yv: float = compute_smooth_arch_y(lerpf(z_min, z_max, float(i) / 16.0), z_max)
		profile[i] = yv; min_y = minf(min_y, yv)
	battle.set("_bridge_deck_profile", profile); battle.set("_bridge_deck_min_y", min_y)
	var b_body := StaticBody3D.new(); b_body.name = "GreybridgeCollision3D"; b_body.collision_layer = 1
	var slab_zs: Array[float] = [z_min - 1.25]
	for bi: int in range(17): slab_zs.append(lerpf(z_min, z_max, float(bi) / 16.0))
	slab_zs.append(z_max + 1.25)
	for i: int in range(slab_zs.size() - 1):
		var z0: float = slab_zs[i]; var z1: float = slab_zs[i + 1]; var sl: float = z1 - z0
		var y0: float = float(battle.call("sample_walkable_height", 0.0, z0))
		var y1: float = float(battle.call("sample_walkable_height", 0.0, z1))
		var sr: float = atan2(y1 - y0, sl)
		var scol := CollisionShape3D.new(); var sbox := BoxShape3D.new()
		sbox.size = Vector3(maxf(4.2, half_w * 2.15), 0.35, sqrt(sl * sl + (y1 - y0) * (y1 - y0)) + 0.08)
		scol.shape = sbox; scol.position = Vector3(0.0, (y0 + y1) * 0.5 - 0.175 / maxf(0.5, cos(sr)), (z0 + z1) * 0.5)
		scol.rotation.x = -sr; b_body.add_child(scol)
	for px_sign: float in [-1.0, 1.0]:
		var pcol := CollisionShape3D.new(); var pbox := BoxShape3D.new()
		pbox.size = Vector3(0.55, 4.2, (z_max - z_min) + 2.6); pcol.shape = pbox
		pcol.position = Vector3(px_sign * (half_w + 0.08), 1.9, 0.0); b_body.add_child(pcol)
	battle.add_child(b_body); arena_bodies.append(b_body); b_body.collision_layer = 0
	var nav_reg := NavigationRegion3D.new(); nav_reg.name = "GreybridgeNavRegion3D"
	var nm := NavigationMesh.new(); var verts := PackedVector3Array()
	var polys: Array[PackedInt32Array] = []
	var aq := func(a: Vector3, b: Vector3, c: Vector3, d: Vector3) -> void:
		var bs: int = verts.size(); verts.append(a); verts.append(b); verts.append(c); verts.append(d)
		polys.append(PackedInt32Array([bs, bs + 1, bs + 2, bs + 3]))
	var bw: float = half_w - 0.15
	for i: int in range(8):
		var z0: float = lerpf(z_min, z_max, float(i) / 8.0); var z1: float = lerpf(z_min, z_max, float(i + 1) / 8.0)
		aq.call(Vector3(-bw, compute_smooth_arch_y(z0, z_max), z0), Vector3(bw, compute_smooth_arch_y(z0, z_max), z0), Vector3(bw, compute_smooth_arch_y(z1, z_max), z1), Vector3(-bw, compute_smooth_arch_y(z1, z_max), z1))
	aq.call(Vector3(-28, 0.02, z_max), Vector3(28, 0.02, z_max), Vector3(28, 0.02, 28), Vector3(-28, 0.02, 28))
	aq.call(Vector3(-28, 0.02, -28), Vector3(28, 0.02, -28), Vector3(28, 0.02, z_min), Vector3(-28, 0.02, z_min))
	nm.set_vertices(verts)
	for p: PackedInt32Array in polys: nm.add_polygon(p)
	nav_reg.navigation_mesh = nm; battle.add_child(nav_reg)
	return {"profile": profile, "min_y": min_y, "nav_region": nav_reg}

static func build_extra_biomes_and_flag(battle: Node3D) -> Dictionary:
	var forest_root := Node3D.new(); forest_root.name = "ForestRoadBiomeRoot"; forest_root.visible = false
	var f_fl := MeshInstance3D.new(); var fpm := PlaneMesh.new(); fpm.size = Vector2(160, 160); f_fl.mesh = fpm
	f_fl.material_override = Vault.make_pbr_material("meadow_grass", Color(0.24, 0.29, 0.21), Vector3(0.08, 0.08, 0.08), true, 0.93)
	forest_root.add_child(f_fl)
	var f_rd := MeshInstance3D.new(); var frm := PlaneMesh.new(); frm.size = Vector2(7.6, 150); f_rd.mesh = frm
	f_rd.material_override = Vault.make_pbr_material("wet_mud", Color(0.36, 0.31, 0.24), Vector3(0.25, 0.25, 0.25), true, 0.90)
	f_rd.position.y = 0.03; forest_root.add_child(f_rd)
	var rst := SurfaceTool.new(); rst.begin(Mesh.PRIMITIVE_TRIANGLES)
	var rng := RandomNumberGenerator.new(); rng.seed = 99421
	for i: int in range(28):
		var side: float = -1.0 if (i % 2 == 0) else 1.0
		var rx: float = side * rng.randf_range(5.6, 18.0); var rz: float = rng.randf_range(-28.0, 28.0)
		var bs := rng.randf_range(1.2, 2.6)
		DestructibleFortification.append_beveled_block(rst, Vector3(bs, bs * 0.72, bs * 0.92), Transform3D(Basis(Vector3.UP, rng.randf_range(0.0, TAU)), Vector3(rx, bs * 0.25, rz)), 0.60)
	rst.generate_normals()
	var fr := MeshInstance3D.new(); fr.mesh = rst.commit()
	fr.material_override = Vault.make_pbr_material("granite_cliff", Color(0.38, 0.40, 0.43), Vector3(0.4, 0.4, 0.4), true, 0.92)
	fr.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; forest_root.add_child(fr)
	battle.add_child(forest_root)
	var f_col_b := StaticBody3D.new(); f_col_b.name = "ForestRoadCollider3D"; f_col_b.collision_layer = 0
	var fcs := CollisionShape3D.new(); var fbx := BoxShape3D.new(); fbx.size = Vector3(160, 1, 160); fcs.shape = fbx; fcs.position.y = -0.5; f_col_b.add_child(fcs); battle.add_child(f_col_b)

	var steppe_root := Node3D.new(); steppe_root.name = "SteppePlainBiomeRoot"; steppe_root.visible = false
	var s_fl := MeshInstance3D.new(); var spm := PlaneMesh.new(); spm.size = Vector2(220, 220); s_fl.mesh = spm
	s_fl.material_override = Vault.make_pbr_material("meadow_grass", Color(0.56, 0.48, 0.28), Vector3(0.06, 0.06, 0.06), true, 0.94)
	steppe_root.add_child(s_fl); battle.add_child(steppe_root)
	var s_col_b := StaticBody3D.new(); s_col_b.name = "SteppePlainCollider3D"; s_col_b.collision_layer = 0
	var scs := CollisionShape3D.new(); var sbx := BoxShape3D.new(); sbx.size = Vector3(220, 1, 220); scs.shape = sbx; scs.position.y = -0.5; s_col_b.add_child(scs); battle.add_child(s_col_b)

	var flag_node := Node3D.new(); flag_node.name = "TacticalMoveFlag3D"; flag_node.visible = false
	var fm := StandardMaterial3D.new(); fm.albedo_color = Color(0.74, 0.58, 0.28, 0.88); fm.metallic = 0.55; fm.roughness = 0.46
	fm.emission_enabled = true; fm.emission = Color(0.72, 0.54, 0.22) * 0.24; fm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	var fl_st := SurfaceTool.new(); fl_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	DestructibleFortification.append_beveled_block(fl_st, Vector3(0.08, 2.6, 0.08), Transform3D(Basis.IDENTITY, Vector3(0, 1.3, 0)), 0.88)
	DestructibleFortification.append_beveled_block(fl_st, Vector3(1.1, 0.55, 0.04), Transform3D(Basis.IDENTITY, Vector3(0.55, 2.25, 0)), 0.95)
	fl_st.generate_normals()
	var fl_mi := MeshInstance3D.new(); fl_mi.mesh = fl_st.commit(); fl_mi.material_override = fm; flag_node.add_child(fl_mi)
	var ring := MeshInstance3D.new(); var trm := TorusMesh.new(); trm.inner_radius = 0.95; trm.outer_radius = 1.15
	ring.mesh = trm; ring.scale = Vector3(1.0, 0.16, 1.0); ring.position.y = 0.08; ring.material_override = fm; flag_node.add_child(ring)
	battle.add_child(flag_node)
	return {"forest_root": forest_root, "forest_col": f_col_b, "steppe_root": steppe_root, "steppe_col": s_col_b, "move_flag": flag_node}
