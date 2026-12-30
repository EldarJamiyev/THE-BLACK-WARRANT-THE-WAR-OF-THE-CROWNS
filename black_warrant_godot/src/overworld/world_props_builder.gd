class_name WorldPropsBuilder
extends RefCounted
## WorldPropsBuilder — Pure Static Overworld Prop, Mist, Woodsmoke, Waterfall, Forest Chunk,
## Raven MultiMesh, Imperial Road Ribbon, Pine LOD & Ridge OccluderInstance3D Builders for World3D.

static func compute_mesh_aabb(node: Node3D, parent_xf: Transform3D = Transform3D.IDENTITY) -> Dictionary:
	if node.name.begins_with("FoundationSkirt"):
		return { "valid": false, "aabb": AABB() }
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

static func set_shadow_and_range_recursive(node: Node, cast_shadows: bool, max_vis_range: float = 0.0) -> void:
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if cast_shadows else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if max_vis_range > 0.0:
			mi.visibility_range_end = max_vis_range; mi.visibility_range_end_margin = 12.0
			mi.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
	for child: Node in node.get_children():
		set_shadow_and_range_recursive(child, cast_shadows, max_vis_range)

static func make_crag_foundation(top_rad: float, bot_rad: float, depth: float, overlap_top: float, rock_mat: Material) -> MeshInstance3D:
	var total_h: float = maxf(2.2, depth); var rt: float = top_rad * 0.88; var rb: float = bot_rad
	var hh: float = total_h * 0.5; var segs: int = 9
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for s: int in range(segs):
		var a0: float = float(s) * TAU / float(segs); var a1: float = float(s + 1) * TAU / float(segs)
		var p00 := Vector3(cos(a0) * rb, -hh, sin(a0) * rb); var p10 := Vector3(cos(a1) * rb, -hh, sin(a1) * rb)
		var p11 := Vector3(cos(a1) * rt, hh, sin(a1) * rt); var p01 := Vector3(cos(a0) * rt, hh, sin(a0) * rt)
		var u0: float = float(s) / float(segs); var u1: float = float(s + 1) / float(segs)
		st.set_uv(Vector2(u0, 1.0)); st.add_vertex(p00); st.set_uv(Vector2(u1, 1.0)); st.add_vertex(p10); st.set_uv(Vector2(u1, 0.0)); st.add_vertex(p11)
		st.set_uv(Vector2(u0, 1.0)); st.add_vertex(p00); st.set_uv(Vector2(u1, 0.0)); st.add_vertex(p11); st.set_uv(Vector2(u0, 0.0)); st.add_vertex(p01)
		st.set_uv(Vector2(0.5, 0.5)); st.add_vertex(Vector3(0.0, hh, 0.0)); st.set_uv(Vector2(0.5 + cos(a0) * 0.5, 0.5 + sin(a0) * 0.5)); st.add_vertex(p01); st.set_uv(Vector2(0.5 + cos(a1) * 0.5, 0.5 + sin(a1) * 0.5)); st.add_vertex(p11)
	st.generate_normals()
	var mi := MeshInstance3D.new(); mi.mesh = st.commit(); mi.material_override = rock_mat
	mi.position.y = overlap_top - 0.14 - hh; mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return mi

static func build_selection_ring(parent: Node3D) -> Decal:
	var sz: int = 64; var img: Image = Image.create(sz, sz, false, Image.FORMAT_RGBA8)
	for py: int in range(sz):
		for px: int in range(sz):
			var dx: float = (float(px) + 0.5) / float(sz) * 2.0 - 1.0; var dy: float = (float(py) + 0.5) / float(sz) * 2.0 - 1.0
			var r: float = sqrt(dx * dx + dy * dy)
			img.set_pixel(px, py, Color(0.84, 0.68, 0.32, smoothstep(0.78, 0.84, r) * (1.0 - smoothstep(0.89, 0.94, r)) * 0.45))
	var ring := Decal.new(); ring.name = "SelectionRingDecal3D"; ring.texture_albedo = ImageTexture.create_from_image(img)
	ring.size = Vector3(3.3, 6.0, 3.3); ring.upper_fade = 0.25; ring.lower_fade = 0.25; ring.visible = false
	parent.add_child(ring)
	return ring

static func build_roads_3d(parent: Node3D, routes: Array, settlement_positions: Dictionary, world_w: float, world_h: float, surface_sampler: Callable) -> ShaderMaterial:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var road_w: float = 0.028
	for r_v: Variant in routes:
		var r: Dictionary = r_v as Dictionary; var a_id: String = str(r.get("from", "")); var b_id: String = str(r.get("to", ""))
		if not settlement_positions.has(a_id) or not settlement_positions.has(b_id):
			continue
		var pa: Vector3 = settlement_positions[a_id] as Vector3; var pb: Vector3 = settlement_positions[b_id] as Vector3
		var dist: float = pa.distance_to(pb)
		if dist > 26.0:
			continue
		var steps: int = clampi(int(dist * 4.5), 24, 96); var pts: Array[Vector3] = []; var dists: Array[float] = []; var accum: float = 0.0
		var dir_ab: Vector3 = pb - pa; dir_ab.y = 0.0
		var perp: Vector3 = Vector3(-dir_ab.z, 0.0, dir_ab.x).normalized() if dir_ab.length_squared() > 0.01 else Vector3.RIGHT
		var mid_ctrl: Vector3 = pa.lerp(pb, 0.5) + perp * (dist * 0.085 * (1.0 if ((a_id.hash() + b_id.hash()) % 2 == 0) else -1.0))
		for i: int in range(steps + 1):
			var t: float = float(i) / float(steps); var omt: float = 1.0 - t
			var p: Vector3 = pa * (omt * omt) + mid_ctrl * (2.0 * omt * t) + pb * (t * t)
			p.y = maxf(0.16, float(surface_sampler.call(clampf(p.x / world_w + 0.5, 0.0, 1.0), clampf(p.z / world_h + 0.5, 0.0, 1.0)))) + 0.022
			if i > 0:
				accum += pts[i - 1].distance_to(p)
			pts.append(p); dists.append(accum)
		for i: int in range(steps):
			var p0: Vector3 = pts[i]; var p1: Vector3 = pts[i + 1]; var fwd: Vector3 = p1 - p0; fwd.y = 0.0
			if fwd.length_squared() < 0.0001:
				continue
			var side: Vector3 = Vector3(-fwd.z, 0.0, fwd.x).normalized() * road_w; var v0: float = dists[i]; var v1: float = dists[i + 1]
			st.set_normal(Vector3.UP); st.set_uv(Vector2(0.0, v0)); st.add_vertex(p0 - side)
			st.set_normal(Vector3.UP); st.set_uv(Vector2(1.0, v1)); st.add_vertex(p1 + side)
			st.set_normal(Vector3.UP); st.set_uv(Vector2(1.0, v0)); st.add_vertex(p0 + side)
			st.set_normal(Vector3.UP); st.set_uv(Vector2(0.0, v0)); st.add_vertex(p0 - side)
			st.set_normal(Vector3.UP); st.set_uv(Vector2(0.0, v1)); st.add_vertex(p1 - side)
			st.set_normal(Vector3.UP); st.set_uv(Vector2(1.0, v1)); st.add_vertex(p1 + side)
	var road_mat := ShaderMaterial.new(); road_mat.shader = load("res://shaders/campaign_road.gdshader") as Shader
	road_mat.set_shader_parameter("parchment_blend", 0.0); road_mat.set_shader_parameter("dash_frequency", 1.35); road_mat.set_shader_parameter("max_opacity", 0.54)
	var road_mi := MeshInstance3D.new(); road_mi.name = "ImperialRoads3D"; road_mi.mesh = st.commit()
	road_mi.material_override = road_mat; road_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(road_mi)
	return road_mat

static func build_alpine_waterfalls(parent: Node3D, height_img: Image, river_img: Image, bk_pos: Vector3, world_w: float, world_h: float, surface_sampler: Callable, river_sampler: Callable) -> void:
	if height_img == null or river_img == null:
		return
	var rw: int = river_img.get_width(); var rh: int = river_img.get_height(); var candidates: Array[Dictionary] = []
	var ix0: int = int(clampf((bk_pos.x - 28.0) / world_w + 0.5, 0.02, 0.98) * float(rw - 1))
	var ix1: int = int(clampf((bk_pos.x + 28.0) / world_w + 0.5, 0.02, 0.98) * float(rw - 1))
	var iy0: int = int(clampf((bk_pos.z - 26.0) / world_h + 0.5, 0.02, 0.98) * float(rh - 1))
	var iy1: int = int(clampf((bk_pos.z + 26.0) / world_h + 0.5, 0.02, 0.98) * float(rh - 1))
	var du: float = 1.0 / float(rw); var dv: float = 1.0 / float(rh)
	for py: int in range(iy0, iy1 + 1, 2):
		for px: int in range(ix0, ix1 + 1, 2):
			if river_img.get_pixel(px, py).r < 0.34:
				continue
			var u: float = float(px) / float(rw - 1); var v: float = float(py) / float(rh - 1); var hc: float = float(surface_sampler.call(u, v))
			if hc < 0.9:
				continue
			var gx: float = (float(surface_sampler.call(u + du, v)) - float(surface_sampler.call(u - du, v))) * 0.5
			var gz: float = (float(surface_sampler.call(u, v + dv)) - float(surface_sampler.call(u, v - dv))) * 0.5
			if sqrt(gx * gx + gz * gz) > 0.16:
				candidates.append({ "pos": Vector3((u - 0.5) * world_w, hc, (v - 0.5) * world_h), "y": hc })
	candidates.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return float(a["y"]) > float(b["y"]))
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var claimed: Array[Vector3] = []; var basins: Array[Vector3] = []; var chutes: int = 0
	for cand: Dictionary in candidates:
		if chutes >= 7:
			break
		var start_p: Vector3 = cand["pos"] as Vector3; var too_close: bool = false
		for cp: Vector3 in claimed:
			if Vector2(cp.x - start_p.x, cp.z - start_p.z).length() < 2.2:
				too_close = true; break
		if too_close:
			continue
		var path: Array[Vector3] = [start_p]; var cx: float = start_p.x; var cz: float = start_p.z; var cy: float = start_p.y; var flat: int = 0
		for _step: int in range(44):
			var best: float = -999.0; var nx: float = cx; var nz: float = cz; var ny: float = cy
			for d_i: int in range(12):
				var ang: float = float(d_i) * TAU / 12.0; var tx: float = cx + cos(ang) * 0.48; var tz: float = cz + sin(ang) * 0.48
				var tu: float = clampf(tx / world_w + 0.5, 0.01, 0.99); var tv: float = clampf(tz / world_h + 0.5, 0.01, 0.99)
				var ty: float = float(surface_sampler.call(tu, tv)); var drop: float = cy - ty
				var sc: float = drop * 2.2 + float(river_sampler.call(tu, tv)) * 0.65
				if drop > 0.02 and sc > best:
					best = sc; nx = tx; nz = tz; ny = ty
			if best < -100.0 or ny <= 0.45:
				break
			if cy - ny < 0.09:
				flat += 1
				if flat >= 2:
					break
			else:
				flat = 0
			cx = nx; cz = nz; cy = ny; path.append(Vector3(cx, cy, cz))
		if path.size() < 5 or (start_p.y - path[path.size() - 1].y) < 1.35:
			continue
		chutes += 1
		for pp: Vector3 in path:
			claimed.append(pp)
		var np: int = path.size()
		for i: int in range(np - 1):
			var p0: Vector3 = path[i]; var p1: Vector3 = path[i + 1]; var fd: Vector3 = (p1 - p0).normalized()
			var hf: Vector3 = Vector3(fd.x, 0.0, fd.z); hf = (Vector3(0.0, 0.0, 1.0) if hf.length_squared() < 0.0001 else hf.normalized())
			var rv: Vector3 = Vector3(-hf.z, 0.0, hf.x).normalized(); var on: Vector3 = rv.cross(fd).normalized()
			if on.y < 0.0:
				on = -on
			var v0: float = float(i) / float(np - 1); var v1: float = float(i + 1) / float(np - 1)
			var w0: float = lerpf(0.42, 0.78, v0); var w1: float = lerpf(0.42, 0.78, v1)
			var l0: Vector3 = on * lerpf(0.14, 0.24, sin(v0 * PI)); var l1: Vector3 = on * lerpf(0.14, 0.24, sin(v1 * PI))
			st.set_normal(on); st.set_uv(Vector2(0.0, v0)); st.add_vertex(p0 - rv * w0 + l0)
			st.set_normal(on); st.set_uv(Vector2(1.0, v0)); st.add_vertex(p0 + rv * w0 + l0)
			st.set_normal(on); st.set_uv(Vector2(1.0, v1)); st.add_vertex(p1 + rv * w1 + l1)
			st.set_normal(on); st.set_uv(Vector2(0.0, v0)); st.add_vertex(p0 - rv * w0 + l0)
			st.set_normal(on); st.set_uv(Vector2(1.0, v1)); st.add_vertex(p1 + rv * w1 + l1)
			st.set_normal(on); st.set_uv(Vector2(0.0, v1)); st.add_vertex(p1 - rv * w1 + l1)
		basins.append(path[np - 1])
	if chutes > 0:
		var wf_mat := ShaderMaterial.new(); wf_mat.shader = load("res://shaders/waterfall_cascade.gdshader") as Shader
		wf_mat.set_shader_parameter("flow_speed", 1.55); wf_mat.set_shader_parameter("max_alpha", 0.72)
		var wf_mi := MeshInstance3D.new(); wf_mi.name = "AlpineWaterfalls3D"; wf_mi.mesh = st.commit()
		wf_mi.material_override = wf_mat; wf_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; parent.add_child(wf_mi)
		for bi: int in range(basins.size()):
			parent.add_child(make_waterfall_basin_mist(basins[bi] + Vector3(0.0, 0.25, 0.0), bi))

static func make_waterfall_basin_mist(pos: Vector3, idx: int) -> GPUParticles3D:
	var gp := GPUParticles3D.new(); gp.name = "WaterfallMist_%d" % idx; gp.position = pos; gp.amount = 22; gp.lifetime = 3.4
	var pmat := ParticleProcessMaterial.new(); pmat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
	pmat.emission_sphere_radius = 0.55; pmat.direction = Vector3(0.0, 1.0, 0.15); pmat.spread = 58.0
	pmat.initial_velocity_min = 0.25; pmat.initial_velocity_max = 0.62; pmat.gravity = Vector3(0.06, 0.14, 0.04)
	pmat.scale_min = 0.85; pmat.scale_max = 1.85
	var cgrad := Gradient.new(); cgrad.offsets = PackedFloat32Array([0.0, 0.30, 0.72, 1.0])
	cgrad.colors = PackedColorArray([Color(0.84, 0.90, 0.96, 0.0), Color(0.84, 0.90, 0.96, 0.032), Color(0.80, 0.87, 0.94, 0.020), Color(0.80, 0.87, 0.94, 0.0)])
	var cramp := GradientTexture1D.new(); cramp.gradient = cgrad; pmat.color_ramp = cramp; gp.process_material = pmat
	var q := QuadMesh.new(); q.size = Vector2(1.45, 1.25)
	var qmat := StandardMaterial3D.new(); qmat.albedo_texture = _make_radial_tex(Color(1, 1, 1, 0.85), Color(0.92, 0.96, 1.0, 0.30), Color(1, 1, 1, 0.0), 32)
	qmat.vertex_color_use_as_albedo = true; qmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	qmat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED; qmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	qmat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED; q.material = qmat; gp.draw_pass_1 = q
	return gp

static func load_organic_pine_lod_mesh() -> Mesh:
	var inst: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/black-pine-world-lod.glb")
	if inst == null:
		inst = WeaponSocketRig.load_glb_instance("res://assets_3d/black-pine-lod.glb")
	if inst == null:
		return null
	var found_mesh: Mesh = null; var stack: Array[Node] = [inst]
	while not stack.is_empty():
		var cur: Node = stack.pop_back() as Node
		if cur is MeshInstance3D and (cur as MeshInstance3D).mesh != null:
			found_mesh = (cur as MeshInstance3D).mesh.duplicate() as Mesh; break
		for c: Node in cur.get_children():
			stack.append(c)
	inst.free()
	if found_mesh != null:
		var foliage_sh: Shader = load("res://shaders/northern_foliage.gdshader") as Shader
		for s_i: int in range(found_mesh.get_surface_count()):
			var smat: Material = found_mesh.surface_get_material(s_i)
			if smat is BaseMaterial3D:
				var bm: BaseMaterial3D = smat.duplicate() as BaseMaterial3D; var mname: String = bm.resource_name.to_lower()
				var is_bark: bool = mname.contains("bark") or mname.contains("trunk") or mname.contains("wood")
				if not is_bark and bm.albedo_texture != null and foliage_sh != null:
					var fsm := ShaderMaterial.new(); fsm.shader = foliage_sh
					fsm.set_shader_parameter("albedo_tex", bm.albedo_texture); fsm.set_shader_parameter("tint_color", Color(0.68, 0.80, 0.64, 1.0))
					fsm.set_shader_parameter("near_scissor", 0.40); fsm.set_shader_parameter("far_scissor", 0.08); fsm.set_shader_parameter("fade_distance", 135.0)
					found_mesh.surface_set_material(s_i, fsm)
				else:
					bm.cull_mode = BaseMaterial3D.CULL_DISABLED; bm.roughness = maxf(0.86, bm.roughness)
					bm.albedo_color = Color(0.32, 0.25, 0.19) if is_bark else bm.albedo_color; found_mesh.surface_set_material(s_i, bm)
	return found_mesh

static func build_instanced_forests(parent: Node3D, height_img: Image, river_img: Image, steppe_zones: Array[Vector3], footprints: Array[Dictionary], world_w: float, world_h: float, uv_to_world_cb: Callable) -> MultiMeshInstance3D:
	var pine_mesh: Mesh = load_organic_pine_lod_mesh(); var use_glb: bool = pine_mesh != null; var fallback_mat: StandardMaterial3D = null
	if not use_glb:
		var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
		for t: Array in [[0.00, 0.08, 0.30, Color(0.14, 0.10, 0.07)], [0.18, 0.38, 0.56, Color(0.09, 0.17, 0.11)], [0.42, 0.30, 0.82, Color(0.12, 0.22, 0.15)], [0.64, 0.20, 1.05, Color(0.18, 0.28, 0.22)], [0.84, 0.11, 1.18, Color(0.56, 0.64, 0.66)]]:
			for i: int in range(7):
				var a0: float = float(i) * TAU / 7.0; var a1: float = float(i + 1) * TAU / 7.0; var r: float = float(t[1])
				var p0 := Vector3(cos(a0) * r, float(t[0]), sin(a0) * r); var p1 := Vector3(cos(a1) * r, float(t[0]), sin(a1) * r); var pt := Vector3(0.0, float(t[2]), 0.0)
				var n: Vector3 = (p1 - p0).cross(pt - p0).normalized(); var col: Color = t[3] as Color
				st.set_color(col); st.set_normal(n); st.add_vertex(p0); st.set_normal(n); st.add_vertex(p1); st.set_normal(n); st.add_vertex(pt)
		pine_mesh = st.commit(); fallback_mat = StandardMaterial3D.new(); fallback_mat.vertex_color_use_as_albedo = true
		fallback_mat.roughness = 0.88; fallback_mat.subsurf_scatter_enabled = true; fallback_mat.subsurf_scatter_strength = 0.30; fallback_mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	var rng := RandomNumberGenerator.new(); rng.seed = 8420914; var transforms: Array[Transform3D] = []
	var max_trees: int = 1800 if use_glb else 2600; var attempts: int = 0
	var hw: int = height_img.get_width(); var hh: int = height_img.get_height(); var rw: int = river_img.get_width(); var rh: int = river_img.get_height()
	while transforms.size() < max_trees and attempts < 68000:
		attempts += 1; var u: float = rng.randf_range(0.04, 0.96); var v: float = rng.randf_range(0.05, 0.95)
		var px: int = int(u * float(hw - 1)); var py: int = int(v * float(hh - 1)); var hm: Color = height_img.get_pixel(px, py)
		if hm.a < 0.9:
			continue
		var elev_land: float = (((hm.r * 255.0 * 256.0 + hm.g * 255.0) / 65535.0) - 0.25) / 0.75
		var en: float = sin(u * 47.0 + v * 31.0) * 0.045 + cos(u * 83.0 - v * 59.0) * 0.035
		if elev_land < (0.035 + en * 0.25) or elev_land > (0.44 + en * 0.35) or hm.b < (0.43 + en):
			continue
		var wet: bool = false
		for oy: int in [-4, -2, 0, 2, 4]:
			for ox: int in [-4, -2, 0, 2, 4]:
				var rvn: Color = river_img.get_pixel(clampi(px + ox, 0, rw - 1), clampi(py + oy, 0, rh - 1))
				if rvn.r > 0.06 or rvn.b > 0.30:
					wet = true; break
			if wet:
				break
		if wet:
			continue
		var pos: Vector3 = uv_to_world_cb.call(u, v) as Vector3
		var jit: float = sin(pos.x * 0.42 + pos.z * 0.37) * 1.4 + cos(pos.x * 0.19 - pos.z * 0.51) * 0.9
		var blocked: bool = false
		for sz_p: Vector3 in steppe_zones:
			var sr: float = 9.0 + jit
			if pos.distance_squared_to(sz_p) < sr * sr:
				blocked = true; break
		if blocked:
			continue
		for fp: Dictionary in footprints:
			var fpr: float = maxf(2.0, float(fp["rad"]) + jit * 0.55)
			if pos.distance_squared_to(fp["pos"] as Vector3) < fpr * fpr:
				blocked = true; break
		if blocked:
			continue
		var sc: float = rng.randf_range(2.05, 3.65) if use_glb else rng.randf_range(1.05, 2.05)
		var sv: Vector3 = Vector3(sc * 1.72, sc * 0.98, sc * 1.72) if use_glb else Vector3.ONE * sc
		transforms.append(Transform3D(Basis(Vector3.UP, rng.randf_range(0.0, TAU)).scaled(sv), pos - Vector3(0.0, 0.12, 0.0)))
	var buckets: Dictionary = {}
	for xf: Transform3D in transforms:
		var ck: String = "%d_%d" % [clampi(int(floor((xf.origin.x + world_w * 0.5) / (world_w / 8.0))), 0, 7), clampi(int(floor((xf.origin.z + world_h * 0.5) / (world_h / 8.0))), 0, 7)]
		if not buckets.has(ck):
			buckets[ck] = []
		(buckets[ck] as Array).append(xf)
	var froot := Node3D.new(); froot.name = "NorthernPineForests3D"; parent.add_child(froot); var first_mmi: MultiMeshInstance3D = null
	for ck: String in buckets.keys():
		var bucket: Array = buckets[ck] as Array
		if bucket.is_empty():
			continue
		var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = pine_mesh; mm.instance_count = bucket.size()
		for i: int in range(bucket.size()):
			mm.set_instance_transform(i, bucket[i] as Transform3D)
		var mmi := MultiMeshInstance3D.new(); mmi.name = "NorthernPineChunk_" + ck; mmi.multimesh = mm
		if fallback_mat != null:
			mmi.material_override = fallback_mat
		mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; mmi.visibility_range_end = 68.0; mmi.visibility_range_end_margin = 10.0
		froot.add_child(mmi)
		if first_mmi == null:
			first_mmi = mmi
	return first_mmi

static func make_woodsmoke_plume(pos: Vector3) -> GPUParticles3D:
	var gp := GPUParticles3D.new(); gp.position = pos; gp.amount = 8; gp.lifetime = 2.4
	var pmat := ParticleProcessMaterial.new(); pmat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
	pmat.emission_sphere_radius = 0.08; pmat.direction = Vector3(0.25, 1.0, 0.10); pmat.spread = 10.0
	pmat.initial_velocity_min = 0.16; pmat.initial_velocity_max = 0.34; pmat.gravity = Vector3(0.08, 0.04, 0.03); pmat.scale_min = 0.12; pmat.scale_max = 0.28
	var cg := Gradient.new(); cg.offsets = PackedFloat32Array([0.0, 0.35, 1.0])
	cg.colors = PackedColorArray([Color(0.76, 0.78, 0.82, 0.024), Color(0.68, 0.72, 0.76, 0.014), Color(0.65, 0.70, 0.75, 0.0)])
	var cr := GradientTexture1D.new(); cr.gradient = cg; pmat.color_ramp = cr; gp.process_material = pmat
	var q := QuadMesh.new(); q.size = Vector2(0.32, 0.32)
	var qmat := StandardMaterial3D.new(); qmat.albedo_texture = _make_radial_tex(Color(1, 1, 1, 0.85), Color(0.9, 0.92, 0.95, 0.32), Color(1, 1, 1, 0.0), 24)
	qmat.vertex_color_use_as_albedo = true; qmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	qmat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED; qmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; q.material = qmat; gp.draw_pass_1 = q
	return gp

static func build_soaring_ravens(parent: Node3D, bk_pos: Vector3, out_orbits: Array[Dictionary]) -> MultiMeshInstance3D:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var c := Color(0.06, 0.06, 0.08)
	for tri: Array in [[Vector3(0.0, 0.0, -0.18), Vector3(-0.34, 0.06, 0.06), Vector3(0.0, 0.0, 0.14)], [Vector3(0.0, 0.0, -0.18), Vector3(0.0, 0.0, 0.14), Vector3(0.34, 0.06, 0.06)]]:
		for v: Vector3 in tri:
			st.set_color(c); st.set_normal(Vector3.UP); st.add_vertex(v)
	var bmat := StandardMaterial3D.new(); bmat.vertex_color_use_as_albedo = true; bmat.cull_mode = BaseMaterial3D.CULL_DISABLED; bmat.roughness = 0.85
	var rng := RandomNumberGenerator.new(); rng.seed = 900142; out_orbits.clear()
	for _i: int in range(18):
		out_orbits.append({ "center": bk_pos + Vector3(rng.randf_range(-24.0, 24.0), rng.randf_range(2.2, 5.2), rng.randf_range(-20.0, 20.0)), "rad": rng.randf_range(5.5, 13.0), "spd": rng.randf_range(0.24, 0.48), "phase": rng.randf_range(0.0, TAU), "sc": rng.randf_range(0.11, 0.17) })
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = st.commit(); mm.instance_count = out_orbits.size()
	var mmi := MultiMeshInstance3D.new(); mmi.name = "NorthernRavens3D"; mmi.multimesh = mm; mmi.material_override = bmat
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; parent.add_child(mmi)
	return mmi

static func build_alpine_valley_mist(parent: Node3D, bk_pos: Vector3) -> GPUParticles3D:
	var mist := GPUParticles3D.new(); mist.name = "AlpineValleyMist3D"
	mist.position = Vector3(bk_pos.x, maxf(1.4, bk_pos.y - 0.5), bk_pos.z + 3.5); mist.amount = 14; mist.lifetime = 11.0; mist.preprocess = 3.0
	mist.visibility_aabb = AABB(Vector3(-34.0, -5.0, -34.0), Vector3(68.0, 12.0, 68.0))
	var pm := ParticleProcessMaterial.new(); pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX; pm.emission_box_extents = Vector3(24.0, 1.0, 20.0)
	pm.direction = Vector3(0.88, 0.03, 0.22); pm.spread = 18.0; pm.initial_velocity_min = 0.40; pm.initial_velocity_max = 0.90; pm.gravity = Vector3(0.0, 0.012, 0.0); pm.scale_min = 1.6; pm.scale_max = 3.0
	var cg := Gradient.new(); cg.offsets = PackedFloat32Array([0.0, 0.28, 0.72, 1.0])
	cg.colors = PackedColorArray([Color(0.66, 0.74, 0.84, 0.0), Color(0.68, 0.76, 0.86, 0.095), Color(0.64, 0.72, 0.82, 0.070), Color(0.60, 0.68, 0.78, 0.0)])
	var cr := GradientTexture1D.new(); cr.gradient = cg; pm.color_ramp = cr; mist.process_material = pm
	var ribbon := QuadMesh.new(); ribbon.size = Vector2(2.2, 0.72)
	var rmat := StandardMaterial3D.new(); rmat.albedo_texture = _make_radial_tex(Color(0.92, 0.96, 1.0, 0.85), Color(0.82, 0.88, 0.96, 0.32), Color(0.75, 0.82, 0.90, 0.0), 48)
	rmat.vertex_color_use_as_albedo = true; rmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; rmat.billboard_mode = BaseMaterial3D.BILLBOARD_FIXED_Y
	rmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; rmat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED; ribbon.material = rmat; mist.draw_pass_1 = ribbon
	parent.add_child(mist)
	return mist

static func build_ridge_occluders(parent: Node3D, world_w: float, world_h: float, height_sampler: Callable) -> int:
	var root := Node3D.new(); root.name = "WorldRidgeOccluders3D"; var placed: int = 0
	for gx: int in range(2, 11, 2):
		for gz: int in range(1, 6, 2):
			var u: float = float(gx) / 12.0; var v: float = float(gz) / 7.0; var h: float = float(height_sampler.call(u, v))
			if h < 4.5:
				continue
			var occ := OccluderInstance3D.new(); occ.name = "RidgeOcc_%d_%d" % [gx, gz]
			var bx := BoxOccluder3D.new(); bx.size = Vector3(14.0, maxf(3.0, h * 0.72), 8.0)
			occ.occluder = bx; occ.position = Vector3((u - 0.5) * world_w, h * 0.35, (v - 0.5) * world_h)
			root.add_child(occ); placed += 1
	parent.add_child(root)
	return placed

static func _make_radial_tex(c0: Color, c1: Color, c2: Color, sz: int) -> GradientTexture2D:
	var fg := Gradient.new(); fg.offsets = PackedFloat32Array([0.0, 0.5, 1.0]); fg.colors = PackedColorArray([c0, c1, c2])
	var ft := GradientTexture2D.new(); ft.gradient = fg; ft.fill = GradientTexture2D.FILL_RADIAL
	ft.fill_from = Vector2(0.5, 0.5); ft.fill_to = Vector2(0.5, 0.0); ft.width = sz; ft.height = sz
	return ft

const CULTURE_IDS: Array[String] = ["garam", "ashen", "steppe", "avarra", "skeld", "ordel", "thornwald", "valedorn"]
const CULTURE_PROFILES: Dictionary = {
	"garam": { "tint": Color(0.84, 0.86, 0.90), "scale": Vector3(1.0, 1.06, 1.0), "rough": 0.90 }, "ashen": { "tint": Color(0.92, 0.80, 0.78), "scale": Vector3(1.04, 1.12, 1.04), "rough": 0.86 },
	"steppe": { "tint": Color(1.00, 0.90, 0.72), "scale": Vector3(1.08, 0.88, 1.08), "rough": 0.92 }, "avarra": { "tint": Color(0.86, 0.92, 0.96), "scale": Vector3(1.02, 0.98, 1.02), "rough": 0.84 },
	"skeld": { "tint": Color(0.76, 0.80, 0.86), "scale": Vector3(1.05, 0.96, 1.05), "rough": 0.92 }, "ordel": { "tint": Color(0.82, 0.87, 0.86), "scale": Vector3(0.98, 1.08, 0.98), "rough": 0.88 },
	"thornwald": { "tint": Color(0.82, 0.90, 0.78), "scale": Vector3(1.00, 0.94, 1.00), "rough": 0.90 }, "valedorn": { "tint": Color(0.98, 0.93, 0.82), "scale": Vector3(1.06, 1.10, 1.06), "rough": 0.85 },
}

const POLITY_TO_CULTURE: Dictionary = {
	"garam": "garam", "garamov_domain": "garam", "marcher": "garam",
	"ashen": "ashen", "veyrmark": "ashen", "steppe": "steppe",
	"avarran": "avarra", "avarra": "avarra", "skeld": "skeld",
	"ordel": "ordel", "hollow_crown": "ordel", "thornwald": "thornwald",
	"valedorn": "valedorn", "lumenhold": "valedorn",
}

static func resolve_settlement_culture(s: Dictionary) -> String:
	var pid: String = str(s.get("polityId", "")).strip_edges().to_lower()
	if POLITY_TO_CULTURE.has(pid):
		return str(POLITY_TO_CULTURE[pid])
	return CULTURE_IDS[abs(str(s.get("id", "")).hash()) % CULTURE_IDS.size()]

static func get_culture_profile(culture_id: String) -> Dictionary:
	return CULTURE_PROFILES.get(culture_id, CULTURE_PROFILES["garam"]) as Dictionary
