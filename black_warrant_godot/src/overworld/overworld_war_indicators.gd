class_name OverworldWarIndicators
extends Node3D
## OverworldWarIndicators — Live Cartographic Siege Smoke, Trebuchet Markers,
## Drifting Northern Merchant Sea-Cogs & Large-Army Supply-Wagon Trail (Zero Primitive Meshes).

const SUPPLY_WAGON_TROOP_THRESHOLD: int = 120
const SEA_COG_COUNT: int = 6

var besieged_ids: Array[String] = []
var sea_cog_count: int = 0
var wagon_visible: bool = false

var _siege_root: Node3D = null
var _cog_root: Node3D = null
var _wagon_node: Node3D = null
var _settlement_positions: Dictionary = {}
var _cog_orbits: Array[Dictionary] = []
var _smoke_tex: GradientTexture2D = null
var _elapsed: float = 0.0
var _last_tick_ms: int = 0

func _ready() -> void:
	_siege_root = Node3D.new()
	_siege_root.name = "BesiegedMarkers3D"
	add_child(_siege_root)
	_cog_root = Node3D.new()
	_cog_root.name = "MerchantSeaCogs3D"
	add_child(_cog_root)
	_build_supply_wagon()

func setup(settlement_positions: Dictionary, ocean_sampler: Callable = Callable()) -> void:
	_settlement_positions = settlement_positions
	_build_sea_cogs(ocean_sampler)

func set_besieged_settlements(ids: Array[String]) -> int:
	besieged_ids = ids.duplicate()
	for ch: Node in _siege_root.get_children():
		_siege_root.remove_child(ch)
		ch.free()
	var placed: int = 0
	for sid: String in besieged_ids:
		if not _settlement_positions.has(sid):
			continue
		var pos: Vector3 = _settlement_positions[sid] as Vector3
		var marker := Node3D.new()
		marker.name = "SiegeMarker_" + sid
		marker.position = pos
		marker.add_child(_make_siege_smoke_plume(Vector3(0.0, 1.4, 0.0)))
		var treb: Node3D = _load_mini_trebuchet()
		if treb != null:
			treb.position = Vector3(1.15, 0.05, 0.75)
			marker.add_child(treb)
		_siege_root.add_child(marker)
		placed += 1
	return placed

func get_besieged_marker_count() -> int:
	return _siege_root.get_child_count() if _siege_root != null else 0

func get_sea_cog_count() -> int:
	return sea_cog_count

func is_supply_wagon_visible() -> bool:
	return wagon_visible

func update_indicators(delta: float, army_node: Node3D, troop_count: int, is_world_visible: bool) -> void:
	if not is_world_visible:
		return
	# Always sync trailing supply-wagon visibility immediately for large armies (>= 120 troops)
	if _wagon_node != null and is_instance_valid(_wagon_node):
		var show_wagon: bool = (army_node != null and is_instance_valid(army_node) and troop_count >= SUPPLY_WAGON_TROOP_THRESHOLD)
		wagon_visible = show_wagon
		_wagon_node.visible = show_wagon
		if show_wagon:
			var back_dir: Vector3 = -army_node.global_transform.basis.z
			back_dir.y = 0.0
			if back_dir.length_squared() < 0.001:
				back_dir = Vector3.BACK
			var wagon_pos: Vector3 = army_node.position + back_dir.normalized() * 1.15
			_wagon_node.look_at_from_position(wagon_pos, army_node.position, Vector3.UP)

	_elapsed += maxf(0.0, delta)
	var now_ms: int = Time.get_ticks_msec()
	if now_ms - _last_tick_ms < 33:
		return
	_last_tick_ms = now_ms

	# Drift merchant sea-cog boats gently along northern coastal lanes
	for o: Dictionary in _cog_orbits:
		var node: Node3D = o["node"] as Node3D
		if not is_instance_valid(node):
			continue
		var phase: float = float(o["phase"]) + _elapsed * float(o["spd"])
		var center: Vector3 = o["center"] as Vector3
		var span_x: float = float(o["span_x"])
		var span_z: float = float(o["span_z"])
		var p_now := Vector3(center.x + sin(phase) * span_x, 0.19, center.z + cos(phase * 0.7) * span_z)
		var dir := Vector3(cos(phase) * span_x, 0.0, -sin(phase * 0.7) * span_z * 0.7)
		if dir.length_squared() > 0.0001:
			node.look_at_from_position(p_now, p_now + dir.normalized(), Vector3.UP)
		else:
			node.position = p_now

func _build_sea_cogs(ocean_sampler: Callable) -> void:
	for ch: Node in _cog_root.get_children():
		_cog_root.remove_child(ch)
		ch.free()
	_cog_orbits.clear()
	sea_cog_count = 0
	var hull_mesh: ArrayMesh = _build_sea_cog_mesh()
	var hull_mat := StandardMaterial3D.new()
	hull_mat.vertex_color_use_as_albedo = true
	hull_mat.roughness = 0.85
	hull_mat.cull_mode = BaseMaterial3D.CULL_DISABLED

	var lane_centers: Array[Vector3] = [
		Vector3(-92.0, 0.19, -48.0), Vector3(-42.0, 0.19, -56.0), Vector3(12.0, 0.19, -58.0),
		Vector3(64.0, 0.19, -50.0), Vector3(-118.0, 0.19, -12.0), Vector3(98.0, 0.19, -16.0),
	]
	for i: int in range(lane_centers.size()):
		var ctr: Vector3 = lane_centers[i]
		if ocean_sampler.is_valid() and not bool(ocean_sampler.call(ctr)):
			ctr.z -= 12.0
		var boat := MeshInstance3D.new()
		boat.name = "SeaCog_%d" % i
		boat.mesh = hull_mesh
		boat.material_override = hull_mat
		boat.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		boat.position = ctr
		_cog_root.add_child(boat)
		_cog_orbits.append({
			"node": boat, "center": ctr,
			"span_x": 5.5 + float(i % 3) * 2.2, "span_z": 1.6 + float(i % 2) * 1.1,
			"spd": 0.16 + float(i % 3) * 0.04, "phase": float(i) * 1.1,
		})
		sea_cog_count += 1

func _build_supply_wagon() -> void:
	if _wagon_node != null and is_instance_valid(_wagon_node):
		return
	var root := Node3D.new()
	root.name = "ArmySupplyWagon3D"
	var cart: Node3D = null
	if ResourceLoader.exists("res://assets_3d/props/medieval_cart.glb"):
		var packed: PackedScene = ResourceLoader.load("res://assets_3d/props/medieval_cart.glb") as PackedScene
		if packed != null:
			cart = packed.instantiate() as Node3D
	if cart != null:
		cart.scale = Vector3.ONE * 0.36
		root.add_child(cart)
	else:
		var mi := MeshInstance3D.new()
		mi.mesh = _build_procedural_wagon_mesh()
		var wm := StandardMaterial3D.new()
		wm.vertex_color_use_as_albedo = true; wm.roughness = 0.88
		mi.material_override = wm
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		root.add_child(mi)
	root.visible = false
	add_child(root)
	_wagon_node = root

func _has_imported_scn(res_path: String) -> bool:
	var imp_path: String = res_path + ".import"
	if not FileAccess.file_exists(imp_path):
		return false
	var f: FileAccess = FileAccess.open(imp_path, FileAccess.READ)
	if f == null:
		return false
	var txt: String = f.get_as_text()
	f.close()
	var idx: int = txt.find("path=\"res://.godot/imported/")
	if idx == -1:
		return false
	var start: int = idx + 6
	var end_q: int = txt.find("\"", start)
	if end_q <= start:
		return false
	return FileAccess.file_exists(txt.substr(start, end_q - start))

func _load_mini_trebuchet() -> Node3D:
	const TREB_PATH: String = "res://assets_3d/siege/siege_trebuchet.glb"
	if _has_imported_scn(TREB_PATH) and ResourceLoader.exists(TREB_PATH):
		var packed: PackedScene = ResourceLoader.load(TREB_PATH) as PackedScene
		if packed != null:
			var inst: Node3D = packed.instantiate() as Node3D
			if inst != null:
				inst.scale = Vector3.ONE * 0.14
				return inst
	var mi := MeshInstance3D.new()
	mi.mesh = _build_mini_trebuchet_mesh()
	var tm := StandardMaterial3D.new()
	tm.vertex_color_use_as_albedo = true; tm.roughness = 0.88
	mi.material_override = tm
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return mi

func _make_siege_smoke_plume(pos: Vector3) -> GPUParticles3D:
	if _smoke_tex == null:
		var fg := Gradient.new()
		fg.offsets = PackedFloat32Array([0.0, 0.55, 1.0])
		fg.colors = PackedColorArray([Color(0.28, 0.25, 0.24, 0.72), Color(0.36, 0.34, 0.33, 0.30), Color(0.4, 0.4, 0.4, 0.0)])
		_smoke_tex = GradientTexture2D.new()
		_smoke_tex.gradient = fg; _smoke_tex.fill = GradientTexture2D.FILL_RADIAL
		_smoke_tex.fill_from = Vector2(0.5, 0.5); _smoke_tex.fill_to = Vector2(0.5, 0.0)
		_smoke_tex.width = 24; _smoke_tex.height = 24
	var gp := GPUParticles3D.new()
	gp.name = "SiegeSmokePlumeFX"
	gp.position = pos; gp.amount = 14; gp.lifetime = 3.2
	var pm := ParticleProcessMaterial.new()
	pm.direction = Vector3(0.18, 1.0, 0.06); pm.spread = 16.0
	pm.initial_velocity_min = 0.45; pm.initial_velocity_max = 0.95
	pm.gravity = Vector3(0.08, 0.10, 0.02); pm.scale_min = 0.4; pm.scale_max = 1.15
	gp.process_material = pm
	var q := QuadMesh.new(); q.size = Vector2(0.65, 0.65)
	var qm := StandardMaterial3D.new()
	qm.albedo_texture = _smoke_tex; qm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	qm.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED; qm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	qm.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	q.material = qm; gp.draw_pass_1 = q
	return gp

func _build_sea_cog_mesh() -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var wood := Color(0.30, 0.20, 0.12); var sail := Color(0.84, 0.78, 0.66)
	# Tapered wooden hull + square linen sail
	st.set_color(wood); st.set_normal(Vector3.UP)
	st.add_vertex(Vector3(0.0, 0.08, -0.58)); st.add_vertex(Vector3(-0.22, 0.18, 0.34)); st.add_vertex(Vector3(0.22, 0.18, 0.34))
	st.add_vertex(Vector3(-0.22, 0.18, 0.34)); st.add_vertex(Vector3(0.0, 0.14, 0.48)); st.add_vertex(Vector3(0.22, 0.18, 0.34))
	st.set_color(sail); st.set_normal(Vector3.FORWARD)
	st.add_vertex(Vector3(-0.28, 0.28, 0.02)); st.add_vertex(Vector3(0.28, 0.28, 0.02)); st.add_vertex(Vector3(0.24, 0.92, -0.06))
	st.add_vertex(Vector3(-0.28, 0.28, 0.02)); st.add_vertex(Vector3(0.24, 0.92, -0.06)); st.add_vertex(Vector3(-0.24, 0.92, -0.06))
	return st.commit()

func _build_procedural_wagon_mesh() -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var c := Color(0.34, 0.25, 0.16)
	st.set_color(c); st.set_normal(Vector3.UP)
	st.add_vertex(Vector3(-0.22, 0.18, -0.32)); st.add_vertex(Vector3(0.22, 0.18, -0.32)); st.add_vertex(Vector3(0.22, 0.18, 0.32))
	st.add_vertex(Vector3(-0.22, 0.18, -0.32)); st.add_vertex(Vector3(0.22, 0.18, 0.32)); st.add_vertex(Vector3(-0.22, 0.18, 0.32))
	return st.commit()

func _build_mini_trebuchet_mesh() -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var wood := Color(0.32, 0.22, 0.12)
	st.set_color(wood); st.set_normal(Vector3.RIGHT)
	st.add_vertex(Vector3(0.0, 0.0, -0.25)); st.add_vertex(Vector3(0.0, 0.0, 0.25)); st.add_vertex(Vector3(0.0, 0.55, 0.0))
	st.add_vertex(Vector3(-0.04, 0.32, -0.28)); st.add_vertex(Vector3(0.04, 0.32, -0.28)); st.add_vertex(Vector3(0.0, 0.68, 0.35))
	return st.commit()

func shutdown() -> void:
	for r_var: Variant in [_siege_root, _cog_root]:
		if r_var != null and is_instance_valid(r_var):
			for ch: Node in (r_var as Node).get_children():
				(r_var as Node).remove_child(ch)
				ch.free()
	_cog_orbits.clear()
	sea_cog_count = 0
	wagon_visible = false
