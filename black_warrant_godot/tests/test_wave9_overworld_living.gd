extends GutTest
## test_wave9_overworld_living.gd — Wave 9a Verification Suite for 8-Culture Overworld Architecture,
## Static Chunked ProtonBiomeScatter Dressing & Live Cartographic War Indicators.

const _WorldProps := preload("res://src/overworld/world_props_builder.gd")
const _BiomeScatterScript := preload("res://src/overworld/proton_biome_scatter.gd")
const _WarIndicatorsScript := preload("res://src/overworld/overworld_war_indicators.gd")


func _count_banned_primitives(node: Node) -> int:
	var c: int = 0
	if node is MeshInstance3D:
		var m: Mesh = (node as MeshInstance3D).mesh
		if m is BoxMesh or m is CylinderMesh or m is SphereMesh or m is CapsuleMesh:
			c += 1
	for ch: Node in node.get_children():
		c += _count_banned_primitives(ch)
	return c


func test_all_120_settlements_map_to_8_cultures() -> void:
	assert_eq(Vault.settlements.size(), 120, "Vault must load 120 canonical settlements")
	var valid_cultures: Array[String] = _WorldProps.CULTURE_IDS
	assert_eq(valid_cultures.size(), 8, "Exactly 8 architectural cultures required")
	var seen_cultures: Dictionary = {}
	for s_v: Variant in Vault.settlements:
		var sd: Dictionary = s_v as Dictionary
		var cid: String = _WorldProps.resolve_settlement_culture(sd)
		assert_has(valid_cultures, cid, "Settlement %s must map to valid culture" % str(sd.get("id", "")))
		var prof: Dictionary = _WorldProps.get_culture_profile(cid)
		assert_true(prof.has("tint") and prof.has("scale") and prof.has("rough"), "Culture profile complete")
		seen_cultures[cid] = int(seen_cultures.get(cid, 0)) + 1
	assert_eq(seen_cultures.size(), 8, "All 8 cultures must be represented across the 120 settlements")


func test_proton_biome_scatter_static_chunks_zero_primitives() -> void:
	var h_img: Image = Image.create(64, 32, false, Image.FORMAT_RGBA8)
	var r_img: Image = Image.create(64, 32, false, Image.FORMAT_RGBA8)
	r_img.fill(Color(0, 0, 0, 1))
	for y: int in range(32):
		for x: int in range(64):
			var elev: float = 0.27 if x < 16 else (0.72 if x < 32 else (0.55 if x < 48 else 0.42))
			var moist: float = 0.25 if (x >= 48) else 0.65
			h_img.set_pixel(x, y, Color(elev, 0.0, moist, 1.0))
	var scatter: Node3D = _BiomeScatterScript.new()
	add_child_autofree(scatter)
	var sampler := func(u: float, v: float) -> Vector3:
		return Vector3((u - 0.5) * 320.0, 2.0, (v - 0.5) * 160.0)
	var steppe_z: Array[Vector3] = [Vector3(100.0, 2.0, 20.0)]
	var fps: Array[Dictionary] = [{ "pos": Vector3(0.0, 2.0, 0.0), "rad": 6.0 }]
	var chunks: int = int(scatter.call("build_biome_chunks", h_img, r_img, steppe_z, fps, 320.0, 160.0, sampler))
	assert_gt(chunks, 0, "Static biome scatter emits chunked MultiMeshInstance3D nodes")
	assert_gt(int(scatter.call("get_total_instance_count")), 100, "Biome scatter populates dressing instances")
	assert_eq(_count_banned_primitives(scatter), 0, "Biome scatter uses zero banned primitive meshes")
	assert_false(scatter.is_processing(), "Static biome chunks carry zero per-frame _process() overhead")
	assert_no_new_orphans()


func test_overworld_war_indicators_siege_cogs_and_wagon() -> void:
	var wi: Node3D = _WarIndicatorsScript.new()
	add_child_autofree(wi)
	var pos_map: Dictionary = {
		"blackthorne_keep": Vector3(-20.0, 2.0, -18.0),
		"frostgate": Vector3(-12.0, 3.0, -24.0),
	}
	var is_ocean := func(_p: Vector3) -> bool: return true
	wi.call("setup", pos_map, is_ocean)
	assert_eq(int(wi.call("get_sea_cog_count")), 6, "6 northern merchant sea-cog boats created")
	var besieged_arr: Array[String] = ["blackthorne_keep", "frostgate"]
	var placed: int = int(wi.call("set_besieged_settlements", besieged_arr))
	assert_eq(placed, 2, "2 besieged town markers placed with smoke & mini-trebuchet")
	assert_eq(int(wi.call("get_besieged_marker_count")), 2, "Marker child count matches besieged towns")
	assert_eq(_count_banned_primitives(wi), 0, "War indicators use zero banned primitive meshes")

	var army := Node3D.new()
	add_child_autofree(army)
	army.position = Vector3(-10.0, 2.0, -10.0)
	wi.call("update_indicators", 0.05, army, 80, true)
	assert_false(bool(wi.call("is_supply_wagon_visible")), "Small army (<120) hides trailing supply wagon")
	wi.call("update_indicators", 0.05, army, 180, true)
	assert_true(bool(wi.call("is_supply_wagon_visible")), "Large army (>=120) shows trailing supply wagon")

	wi.call("shutdown")
	assert_no_new_orphans()
