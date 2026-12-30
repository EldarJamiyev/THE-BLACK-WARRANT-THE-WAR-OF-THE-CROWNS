class_name ProtonBiomeScatter
extends Node3D
## ProtonBiomeScatter — Static Chunked MultiMesh Biome Dressing for World3D.
## Generates alpine rock outcrops, snow-dusted ridge shrubs, steppe tussocks, and coastal boulders
## respecting SDF/river waterways & settlement footprints with zero per-frame runtime overhead.

const PROTON_SCATTER_SCRIPT: String = "res://addons/proton_scatter/src/scatter.gd"
const CHUNKS_X: int = 8
const CHUNKS_Z: int = 4

var proton_addon_available: bool = false
var _total_chunks: int = 0
var _total_instances: int = 0
var _biome_counts: Dictionary = {
	"alpine_rock": 0,
	"ridge_shrub": 0,
	"steppe_tussock": 0,
	"coastal_boulder": 0,
}

func _ready() -> void:
	proton_addon_available = ResourceLoader.exists(PROTON_SCATTER_SCRIPT)
	set_process(false)

func is_proton_addon_available() -> bool:
	return proton_addon_available

func get_total_chunk_count() -> int:
	return _total_chunks

func get_total_instance_count() -> int:
	return _total_instances

func get_biome_counts() -> Dictionary:
	return _biome_counts.duplicate()

func build_biome_chunks(
	height_img: Image,
	river_img: Image,
	steppe_zones: Array[Vector3],
	settlement_footprints: Array[Dictionary],
	world_w: float,
	world_h: float,
	uv_to_world_cb: Callable
) -> int:
	if height_img == null:
		return 0
	for c: Node in get_children():
		remove_child(c)
		c.free()
	_total_chunks = 0
	_total_instances = 0
	_biome_counts = { "alpine_rock": 0, "ridge_shrub": 0, "steppe_tussock": 0, "coastal_boulder": 0 }

	var meshes: Dictionary = {
		"alpine_rock": _build_faceted_rock_mesh(0.28, 0.22, Color(0.46, 0.48, 0.52)),
		"ridge_shrub": _build_ridge_shrub_mesh(0.22, 0.30, Color(0.20, 0.29, 0.24), Color(0.76, 0.80, 0.86)),
		"steppe_tussock": _build_tussock_mesh(0.24, 0.20, Color(0.56, 0.48, 0.28)),
		"coastal_boulder": _build_faceted_rock_mesh(0.26, 0.14, Color(0.28, 0.30, 0.33)),
	}
	var mats: Dictionary = {}
	for k: String in meshes.keys():
		var m := StandardMaterial3D.new()
		m.vertex_color_use_as_albedo = true
		m.roughness = 0.90 if k != "coastal_boulder" else 0.72
		m.cull_mode = BaseMaterial3D.CULL_DISABLED if k == "steppe_tussock" else BaseMaterial3D.CULL_BACK
		mats[k] = m

	var buckets: Dictionary = {}
	var rng := RandomNumberGenerator.new()
	rng.seed = 9182734
	var hw: int = height_img.get_width()
	var hh: int = height_img.get_height()
	var rw: int = river_img.get_width() if river_img != null else 1
	var rh: int = river_img.get_height() if river_img != null else 1
	var target_total: int = 1200

	var attempts: int = 0
	while _total_instances < target_total and attempts < 14000:
		attempts += 1
		var u: float = rng.randf_range(0.03, 0.97)
		var v: float = rng.randf_range(0.04, 0.96)
		var px: int = int(u * float(hw - 1))
		var py: int = int(v * float(hh - 1))
		var hm: Color = height_img.get_pixel(px, py)
		if hm.a < 0.9:
			continue
		if river_img != null:
			var rpx: int = clampi(int(u * float(rw - 1)), 0, rw - 1)
			var rpy: int = clampi(int(v * float(rh - 1)), 0, rh - 1)
			if river_img.get_pixel(rpx, rpy).r > 0.08:
				continue

		var elev: float = (((hm.r * 255.0 * 256.0 + hm.g * 255.0) / 65535.0) - 0.25) / 0.75
		var pos: Vector3 = uv_to_world_cb.call(u, v) as Vector3
		var near_seat: bool = false
		for fp: Dictionary in settlement_footprints:
			var fr: float = float(fp["rad"]) * 0.85
			if pos.distance_squared_to(fp["pos"] as Vector3) < fr * fr:
				near_seat = true
				break
		if near_seat:
			continue

		var btype: String = _classify_biome_prop(elev, hm.b, v, pos, steppe_zones)
		if btype.is_empty():
			continue
		var cx: int = clampi(int(floor((pos.x + world_w * 0.5) / (world_w / float(CHUNKS_X)))), 0, CHUNKS_X - 1)
		var cz: int = clampi(int(floor((pos.z + world_h * 0.5) / (world_h / float(CHUNKS_Z)))), 0, CHUNKS_Z - 1)
		var bkey: String = "%s_%d_%d" % [btype, cx, cz]
		if not buckets.has(bkey):
			buckets[bkey] = { "type": btype, "xforms": [] }
		var sc: float = rng.randf_range(0.75, 1.55)
		var xf := Transform3D(Basis(Vector3.UP, rng.randf_range(0.0, TAU)).scaled(Vector3.ONE * sc), pos - Vector3(0.0, 0.04, 0.0))
		(buckets[bkey]["xforms"] as Array).append(xf)
		_biome_counts[btype] = int(_biome_counts[btype]) + 1
		_total_instances += 1

	for bkey: String in buckets.keys():
		var rec: Dictionary = buckets[bkey] as Dictionary
		var btype: String = str(rec["type"])
		var xforms: Array = rec["xforms"] as Array
		if xforms.is_empty():
			continue
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.mesh = meshes[btype] as ArrayMesh
		mm.instance_count = xforms.size()
		for i: int in range(xforms.size()):
			mm.set_instance_transform(i, xforms[i] as Transform3D)
		var mmi := MultiMeshInstance3D.new()
		mmi.name = "BiomeChunk_" + bkey
		mmi.multimesh = mm
		mmi.material_override = mats[btype] as StandardMaterial3D
		mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mmi.visibility_range_end = 70.0
		mmi.visibility_range_end_margin = 10.0
		add_child(mmi)
		_total_chunks += 1
	return _total_chunks

func _classify_biome_prop(elev: float, moisture: float, v: float, pos: Vector3, steppe_zones: Array[Vector3]) -> String:
	for sp: Vector3 in steppe_zones:
		if pos.distance_squared_to(sp) < 12.0 * 12.0:
			return "steppe_tussock"
	if elev <= 0.06 and elev >= 0.005:
		return "coastal_boulder"
	if elev >= 0.36:
		return "alpine_rock"
	if elev >= 0.22 and v < 0.52:
		return "ridge_shrub"
	if moisture < 0.38 and elev > 0.06:
		return "steppe_tussock"
	return ""

func _build_faceted_rock_mesh(rad: float, height: float, col: Color) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var segs: int = 6
	var apex := Vector3(0.03 * rad, height, -0.02 * rad)
	for i: int in range(segs):
		var a0: float = float(i) * TAU / float(segs)
		var a1: float = float(i + 1) * TAU / float(segs)
		var r0: float = rad * (0.85 + 0.22 * sin(a0 * 3.0))
		var r1: float = rad * (0.85 + 0.22 * sin(a1 * 3.0))
		var p0 := Vector3(cos(a0) * r0, 0.0, sin(a0) * r0)
		var p1 := Vector3(cos(a1) * r1, 0.0, sin(a1) * r1)
		var n: Vector3 = (p1 - p0).cross(apex - p0).normalized()
		st.set_color(col); st.set_normal(n); st.add_vertex(p0)
		st.set_normal(n); st.add_vertex(p1); st.set_normal(n); st.add_vertex(apex)
	return st.commit()

func _build_ridge_shrub_mesh(rad: float, height: float, foliage_col: Color, snow_col: Color) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var segs: int = 6
	for tier_i: int in range(2):
		var y0: float = float(tier_i) * height * 0.42
		var yt: float = y0 + height * 0.58
		var tr: float = rad * (1.0 - float(tier_i) * 0.28)
		var c: Color = snow_col if tier_i == 1 else foliage_col
		var apex := Vector3(0.0, yt, 0.0)
		for i: int in range(segs):
			var a0: float = float(i) * TAU / float(segs)
			var a1: float = float(i + 1) * TAU / float(segs)
			var p0 := Vector3(cos(a0) * tr, y0, sin(a0) * tr)
			var p1 := Vector3(cos(a1) * tr, y0, sin(a1) * tr)
			var n: Vector3 = (p1 - p0).cross(apex - p0).normalized()
			st.set_color(c); st.set_normal(n); st.add_vertex(p0)
			st.set_normal(n); st.add_vertex(p1); st.set_normal(n); st.add_vertex(apex)
	return st.commit()

func _build_tussock_mesh(width: float, height: float, col: Color) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for k: int in range(3):
		var ang: float = float(k) * PI / 3.0
		var dx: float = cos(ang) * width * 0.5
		var dz: float = sin(ang) * width * 0.5
		var p0 := Vector3(-dx, 0.0, -dz)
		var p1 := Vector3(dx, 0.0, dz)
		var pt := Vector3(0.0, height, 0.0)
		st.set_color(col); st.set_normal(Vector3.UP); st.add_vertex(p0)
		st.add_vertex(p1); st.add_vertex(pt)
	return st.commit()
