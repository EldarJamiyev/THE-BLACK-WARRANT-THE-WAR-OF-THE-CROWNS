extends Node3D
## World3D — 3D Continental Atlas & Living Campaign Map (Native Godot 4.8 Vulkan Forward+).
## Extracted pure prop, mist, waterfall, forest chunk, raven & ridge occluder builders into WorldPropsBuilder.

const _WeatherDirectorScript := preload("res://src/visuals/weather_season_director.gd")
const _WorldProps := preload("res://src/overworld/world_props_builder.gd")
const _LandmarkSilhouettes := preload("res://src/overworld/landmark_silhouette_builder.gd")
const LANDMARK_HERO_SEAT_IDS: Array[String] = [
	"blackthorne_keep", "frostgate", "greybridge", "widows_notch",
	"valedorn_city", "aurevannis", "krakens_reach", "rimegard",
	"the_monolith", "falcrest", "goldmere", "lumenhold", "quillspire", "silvercross", "elyrath_ruins"
]
const _BiomeScatterScript := preload("res://src/overworld/proton_biome_scatter.gd")
const _WarIndicatorsScript := preload("res://src/overworld/overworld_war_indicators.gd")
const _PlanarWaterScript := preload("res://src/visuals/planar_water_reflection.gd")

signal settlement_clicked(settlement_id: String)
signal settlement_right_clicked(settlement_id: String)
signal party_encounter_clicked(party: Dictionary)
signal terrain_march_clicked()
signal travel_status_changed(speed_kmh: float, target_name: String, paused: bool, terrain_tag: String)
signal encounter_prompt_requested(party_info: Dictionary)

const WORLD_W: float = 320.0
const WORLD_H: float = 160.0
const HEIGHT_SCALE: float = 20.0
const MESH_X: int = 512
const MESH_Z: int = 256

var height_img: Image
var polity_img: Image
var river_img: Image
var splat_img: Image
var terrain_mat: ShaderMaterial
var ocean_mat: ShaderMaterial
var _road_mat: ShaderMaterial
var camera_rig: Node3D
var camera: Camera3D
var sun_light: DirectionalLight3D
var snow_particles: GPUParticles3D
var army_node: Node3D
var labels_layer: Control
var title_orbit_mode: bool = true
var cam_target: Vector3 = Vector3.ZERO
var cam_dist: float = 22.0
var cam_yaw: float = 0.45
var cam_pitch: float = -0.46
var target_cam_pos: Vector3 = Vector3.ZERO
var target_cam_dist: float = 22.0
var target_cam_yaw: float = 0.45
var _dragging_pan: bool = false
var _dragging_rot: bool = false
var _lmb_down_pos: Vector2 = Vector2.ZERO
var _glide_active: bool = false
var _glide_t: float = 0.0
var _glide_duration: float = 0.58
var _glide_start_pos: Vector3 = Vector3.ZERO
var _glide_start_dist: float = 22.0
var _settlement_positions: Dictionary = {}
var _loaded_glb_scenes: Dictionary = {}
var _beacon_lights: Array = []
var _sky_mat: ProceduralSkyMaterial
var _world_env: Environment
var _selection_ring: Decal
var _raven_mmi: MultiMeshInstance3D
var _raven_orbits: Array[Dictionary] = []
var party_follow_mode: bool = false
var _profile_volumetric_fog: bool = false
var _profile_dof: bool = false
var _profile_tier: int = 2
var _pine_forest_mmi: MultiMeshInstance3D = null
var _cam_attr: CameraAttributesPractical = null
var _world_particles: Array[GPUParticles3D] = []
var _valley_mist_particles: GPUParticles3D = null
var _rock_mat_cache: StandardMaterial3D = null
var _biome_prefab_cache: Dictionary = {}
var _settlement_footprints: Array[Dictionary] = []
var _steppe_zones: Array[Vector3] = []
var weather_director: Node = null
var travel_controller: OverworldTravelController = null
var party_sim: WorldPartySim = null
var settlement_markers: SettlementMarkers = null
var biome_scatter: Node3D = null
var war_indicators: Node3D = null
var planar_water: Node3D = null
var _settlement_cultures: Dictionary = {}
var _inspector_occluder_rect: Rect2 = Rect2()
var _last_raven_tick_ms: int = 0
var _last_label_tick_ms: int = 0
var _cached_cam_wp: Vector3 = Vector3(0.0, 30.0, 30.0)
var _last_winter_applied: float = -1.0

func _ready() -> void:
	_setup_environment_and_sun()
	_load_world_maps()
	_build_terrain_and_ocean()
	_preload_blender_models()
	_build_settlements_3d()
	_selection_ring = _WorldProps.build_selection_ring(self)
	_road_mat = _WorldProps.build_roads_3d(self, Vault.routes, _settlement_positions, WORLD_W, WORLD_H, Callable(self, "_sample_surface_y"))
	var bk_pos: Vector3 = _settlement_positions.get("blackthorne_keep", Vector3(0.0, 2.0, -18.0)) as Vector3
	if height_img != null and river_img != null and _settlement_positions.has("blackthorne_keep"):
		_WorldProps.build_alpine_waterfalls(self, height_img, river_img, bk_pos, WORLD_W, WORLD_H, Callable(self, "_sample_surface_y"), Callable(self, "_sample_river_at_uv"))
	_pine_forest_mmi = _WorldProps.build_instanced_forests(self, height_img, river_img, _steppe_zones, _settlement_footprints, WORLD_W, WORLD_H, Callable(self, "uv_to_world"))
	_raven_mmi = _WorldProps.build_soaring_ravens(self, _settlement_positions.get("blackthorne_keep", Vector3.ZERO) as Vector3, _raven_orbits)
	_valley_mist_particles = _WorldProps.build_alpine_valley_mist(self, bk_pos)
	_WorldProps.build_ridge_occluders(self, WORLD_W, WORLD_H, Callable(self, "_sample_surface_y"))
	biome_scatter = _BiomeScatterScript.new(); biome_scatter.name = "ProtonBiomeScatter"; add_child(biome_scatter)
	biome_scatter.call("build_biome_chunks", height_img, river_img, _steppe_zones, _settlement_footprints, WORLD_W, WORLD_H, Callable(self, "uv_to_world"))
	war_indicators = _WarIndicatorsScript.new(); war_indicators.name = "OverworldWarIndicators"; add_child(war_indicators)
	war_indicators.call("setup", _settlement_positions, Callable(self, "_is_ocean_water_at_world"))

	settlement_markers = SettlementMarkers.new(); settlement_markers.name = "SettlementMarkers"; add_child(settlement_markers)
	travel_controller = OverworldTravelController.new(); travel_controller.name = "OverworldTravelController"; add_child(travel_controller)
	travel_controller.setup(_settlement_positions, Callable(self, "_sample_surface_y"), Callable(self, "_is_ocean_water_at_world"))
	travel_controller.travel_status_changed.connect(func(spd: float, tname: String, paused: bool, ttag: String) -> void:
		travel_status_changed.emit(spd, tname, paused, ttag)
	)
	army_node = travel_controller.army_node
	party_sim = WorldPartySim.new(); party_sim.name = "WorldPartySim"; add_child(party_sim)
	party_sim.setup(_settlement_positions, Callable(self, "_sample_surface_y"))
	party_sim.encounter_prompt_requested.connect(func(info: Dictionary) -> void:
		encounter_prompt_requested.emit(info)
	)
	_setup_camera_and_snow()
	focus_settlement("blackthorne_keep", true)

func _setup_environment_and_sun() -> void:
	var env := Environment.new()
	var pano: PanoramaSkyMaterial = _WeatherDirectorScript.configure_sky_ibl(env, 0, 6.0, 0.84)
	if pano == null:
		env.background_mode = Environment.BG_SKY
		var sky := Sky.new(); var sm := ProceduralSkyMaterial.new()
		sm.sky_top_color = Color(0.16, 0.25, 0.38); sm.sky_horizon_color = Color(0.64, 0.70, 0.76); sm.sky_curve = 0.14
		sm.ground_bottom_color = Color(0.08, 0.10, 0.13); sm.ground_horizon_color = Color(0.46, 0.52, 0.58)
		sm.sun_angle_max = 18.0; sm.sun_curve = 0.08; sky.sky_material = sm; _sky_mat = sm; env.sky = sky
		env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.227, 0.306, 0.424); env.ambient_light_sky_contribution = 0.65; env.ambient_light_energy = 0.52
	_WeatherDirectorScript.configure_agx_environment(env, false)
	env.ssao_enabled = false; env.ssao_radius = 1.8; env.ssao_intensity = 1.35; env.ssil_enabled = false; env.ssil_intensity = 0.58
	env.glow_enabled = false; env.fog_enabled = true; env.fog_light_color = Color(0.50, 0.58, 0.68)
	env.fog_density = 0.0022; env.fog_aerial_perspective = 0.68; env.volumetric_fog_enabled = false
	env.volumetric_fog_density = 0.0052; env.volumetric_fog_albedo = Color(0.58, 0.66, 0.76)
	env.volumetric_fog_emission = Color(0.015, 0.020, 0.028); env.volumetric_fog_length = 175.0
	_world_env = env
	var we := WorldEnvironment.new(); we.environment = env; add_child(we)

	sun_light = DirectionalLight3D.new(); sun_light.light_color = Color(1.0, 0.824, 0.616); sun_light.light_energy = 1.72
	sun_light.shadow_enabled = true; sun_light.shadow_bias = 0.03
	_WeatherDirectorScript.apply_soft_shadow_settings(sun_light, GameSettings.soft_shadow_mode)
	sun_light.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS; sun_light.directional_shadow_max_distance = 220.0
	sun_light.rotation_degrees = Vector3(-20.0, -48.0, 0.0); add_child(sun_light)

func _load_world_maps() -> void:
	height_img = Image.load_from_file(ProjectSettings.globalize_path("res://world/heightmap.png"))
	polity_img = Image.load_from_file(ProjectSettings.globalize_path("res://world/polity_map.png"))
	river_img = Image.load_from_file(ProjectSettings.globalize_path("res://world/river_map.png"))
	var sp_abs: String = ProjectSettings.globalize_path("res://world/splatmap.png")
	if FileAccess.file_exists(sp_abs):
		splat_img = Image.load_from_file(sp_abs)

func sample_height_at_uv(u: float, v: float) -> float:
	if height_img == null:
		return 0.0
	var w: int = height_img.get_width(); var h_img: int = height_img.get_height()
	var fx: float = clampf(u, 0.0, 1.0) * float(w - 1); var fy: float = clampf(v, 0.0, 1.0) * float(h_img - 1)
	var x0: int = clampi(int(floor(fx)), 0, w - 1); var y0: int = clampi(int(floor(fy)), 0, h_img - 1)
	var x1: int = mini(x0 + 1, w - 1); var y1: int = mini(y0 + 1, h_img - 1)
	var tx: float = fx - float(x0); var ty: float = fy - float(y0)
	var c00: Color = height_img.get_pixel(x0, y0); var c10: Color = height_img.get_pixel(x1, y0)
	var c01: Color = height_img.get_pixel(x0, y1); var c11: Color = height_img.get_pixel(x1, y1)
	var h00: float = (c00.r * 255.0 * 256.0 + c00.g * 255.0) / 65535.0; var h10: float = (c10.r * 255.0 * 256.0 + c10.g * 255.0) / 65535.0
	var h01: float = (c01.r * 255.0 * 256.0 + c01.g * 255.0) / 65535.0; var h11: float = (c11.r * 255.0 * 256.0 + c11.g * 255.0) / 65535.0
	return (lerpf(lerpf(h00, h10, tx), lerpf(h01, h11, tx), ty) - 0.25) * HEIGHT_SCALE

func _sample_river_at_uv(u: float, v: float) -> float:
	if river_img == null:
		return 0.0
	return river_img.get_pixel(clampi(int(clampf(u, 0.0, 1.0) * float(river_img.get_width() - 1)), 0, river_img.get_width() - 1), clampi(int(clampf(v, 0.0, 1.0) * float(river_img.get_height() - 1)), 0, river_img.get_height() - 1)).r

func _sample_surface_y(u: float, v: float) -> float:
	return sample_height_at_uv(u, v) - _sample_river_at_uv(u, v) * 0.032 * HEIGHT_SCALE

func _sample_footprint_min_y(u: float, v: float, world_radius: float) -> float:
	var min_y: float = _sample_surface_y(u, v); var du: float = world_radius / WORLD_W; var dv: float = world_radius / WORLD_H
	for i: int in range(8):
		var ang: float = float(i) * TAU / 8.0
		min_y = minf(min_y, _sample_surface_y(clampf(u + cos(ang) * du, 0.0, 1.0), clampf(v + sin(ang) * dv, 0.0, 1.0)))
	return min_y

func uv_to_world(u: float, v: float) -> Vector3:
	return Vector3((u - 0.5) * WORLD_W, maxf(0.15, sample_height_at_uv(u, v)), (v - 0.5) * WORLD_H)

func _build_terrain_and_ocean() -> void:
	var h_tex := ImageTexture.create_from_image(height_img)
	var p_tex := ImageTexture.create_from_image(polity_img)
	var r_tex := ImageTexture.create_from_image(river_img)
	var pm := PlaneMesh.new(); pm.size = Vector2(WORLD_W, WORLD_H); pm.subdivide_width = MESH_X; pm.subdivide_depth = MESH_Z
	terrain_mat = ShaderMaterial.new(); terrain_mat.shader = load("res://shaders/world_terrain.gdshader")
	terrain_mat.set_shader_parameter("heightmap_tex", h_tex); terrain_mat.set_shader_parameter("polity_tex", p_tex); terrain_mat.set_shader_parameter("river_tex", r_tex)
	if splat_img != null:
		terrain_mat.set_shader_parameter("splatmap_tex", ImageTexture.create_from_image(splat_img))
		terrain_mat.set_shader_parameter("use_splatmap", true)
	if ResourceLoader.exists("res://assets/textures/world_spline_sdf.png"):
		var sdf_tex: Texture2D = ResourceLoader.load("res://assets/textures/world_spline_sdf.png") as Texture2D
		if sdf_tex != null:
			terrain_mat.set_shader_parameter("spline_sdf_tex", sdf_tex); terrain_mat.set_shader_parameter("use_spline_sdf", true)
	terrain_mat.set_shader_parameter("tex_rock", Vault.load_pbr_tex("granite_cliff", "albedo"))
	terrain_mat.set_shader_parameter("tex_rock_nrm", Vault.load_pbr_tex("granite_cliff", "normal"))
	terrain_mat.set_shader_parameter("tex_grass", Vault.load_pbr_tex("meadow_grass", "albedo"))
	terrain_mat.set_shader_parameter("tex_grass_nrm", Vault.load_pbr_tex("meadow_grass", "normal"))
	terrain_mat.set_shader_parameter("tex_forest", Vault.load_art_texture("assets/textures/micro/forest-floor.webp"))
	terrain_mat.set_shader_parameter("tex_snow", Vault.load_pbr_tex("alpine_snow", "albedo"))
	terrain_mat.set_shader_parameter("tex_snow_nrm", Vault.load_pbr_tex("alpine_snow", "normal"))
	terrain_mat.set_shader_parameter("use_pbr_normals", false); terrain_mat.set_shader_parameter("height_scale", HEIGHT_SCALE)
	terrain_mat.set_shader_parameter("political_blend", 0.20); terrain_mat.set_shader_parameter("parchment_blend", 0.0); terrain_mat.set_shader_parameter("winter_amount", 0.25)
	var terrain_mi := MeshInstance3D.new(); terrain_mi.name = "ContinentMesh3D"; terrain_mi.mesh = pm
	terrain_mi.material_override = terrain_mat; terrain_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(terrain_mi)

	var om := PlaneMesh.new(); om.size = Vector2(WORLD_W * 1.4, WORLD_H * 1.4)
	ocean_mat = ShaderMaterial.new(); ocean_mat.shader = load("res://shaders/ocean_water.gdshader")
	ocean_mat.set_shader_parameter("heightmap_tex", h_tex); ocean_mat.set_shader_parameter("river_tex", r_tex); ocean_mat.set_shader_parameter("parchment_blend", 0.0)
	var ocean_mi := MeshInstance3D.new(); ocean_mi.name = "OceanWater3D"; ocean_mi.mesh = om
	ocean_mi.material_override = ocean_mat; ocean_mi.position = Vector3(0.0, 0.14, 0.0); add_child(ocean_mi)

func _preload_blender_models() -> void:
	for mid: String in ["blackthorne-keep", "frostgate-redoubt", "greybridge-crossing", "widows-notch", "black-pine", "basalt-pillar", "frontier-cairn", "watch-brazier-heather"]:
		var abs_p: String = ProjectSettings.globalize_path("res://assets_3d/%s.glb" % mid)
		if FileAccess.file_exists(abs_p):
			_loaded_glb_scenes[mid] = abs_p

func _instantiate_glb_normalized(mid: String, target_footprint: float, sink_y: float = 0.25) -> Node3D:
	if not _loaded_glb_scenes.has(mid):
		return null
	var n3: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/%s.glb" % mid)
	if n3 == null:
		return null
	var wrapper := Node3D.new(); wrapper.add_child(n3)
	var res: Dictionary = _WorldProps.compute_mesh_aabb(n3)
	if bool(res["valid"]):
		var aabb: AABB = res["aabb"] as AABB
		var sc: float = target_footprint / maxf(0.001, maxf(aabb.size.x, aabb.size.z))
		var c: Vector3 = aabb.get_center()
		n3.scale = Vector3.ONE * sc; n3.position = Vector3(-c.x * sc, -aabb.position.y * sc - sink_y, -c.z * sc)
	return wrapper

func _make_crag(top_rad: float, bot_rad: float, depth: float, overlap_top: float = 0.0) -> MeshInstance3D:
	if _rock_mat_cache == null:
		_rock_mat_cache = Vault.make_pbr_material("granite_cliff", Color(0.56, 0.55, 0.52), Vector3(0.45, 0.45, 0.45), true, 0.94, 0.01, 0.90)
	return _WorldProps.make_crag_foundation(top_rad, bot_rad, depth, overlap_top, _rock_mat_cache)

func _make_stylized_keep(_pol_color: Color, is_capital: bool, slope_drop: float = 0.0) -> Node3D:
	var root := Node3D.new(); var w_main: float = 1.15 if is_capital else 0.72
	root.add_child(_make_crag(w_main * 1.16, w_main * 1.24, maxf(4.6 if is_capital else 4.2, slope_drop + 3.4), 0.14))
	var inst: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/settlements/alpine_keep.glb" if is_capital else "res://assets_3d/settlements/village_hamlet.glb")
	if inst != null:
		inst.scale = Vector3.ONE * (0.45 if is_capital else 0.36); root.add_child(inst)
	return root

func _enforce_opaque_settlement_materials(node: Node) -> void:
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		if mi.mesh != null:
			for s_i: int in range(mi.mesh.get_surface_count()):
				var smat: Material = mi.get_active_material(s_i)
				if smat is BaseMaterial3D:
					var bm: BaseMaterial3D = smat.duplicate() as BaseMaterial3D
					bm.transparency = BaseMaterial3D.TRANSPARENCY_DISABLED; bm.cull_mode = BaseMaterial3D.CULL_BACK
					bm.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_OPAQUE_ONLY; bm.roughness = maxf(0.68, bm.roughness)
					if bm.emission_enabled:
						bm.emission_energy_multiplier = minf(bm.emission_energy_multiplier, 0.45)
					mi.set_surface_override_material(s_i, bm)
	for child: Node in node.get_children():
		_enforce_opaque_settlement_materials(child)

func count_transparent_settlement_materials() -> int:
	var holder: Node = get_node_or_null("Settlements3D")
	if holder == null:
		return 0
	var bad: int = 0; var stack: Array[Node] = [holder]
	while not stack.is_empty():
		var cur: Node = stack.pop_back() as Node
		if cur is MeshInstance3D:
			var mi: MeshInstance3D = cur as MeshInstance3D
			if mi.mesh != null:
				for s_i: int in range(mi.mesh.get_surface_count()):
					var smat: Material = mi.get_active_material(s_i)
					if smat is BaseMaterial3D:
						var bm: BaseMaterial3D = smat as BaseMaterial3D
						if bm.transparency == BaseMaterial3D.TRANSPARENCY_ALPHA or bm.transparency == BaseMaterial3D.TRANSPARENCY_ALPHA_DEPTH_PRE_PASS:
							bad += 1
		for c: Node in cur.get_children():
			stack.append(c)
	return bad

func _nudge_out_of_river(u: float, v: float, wide_clearance: bool = false) -> Vector2:
	if river_img == null:
		return Vector2(u, v)
	var rw: int = river_img.get_width(); var rh: int = river_img.get_height()
	var px0: int = clampi(int(u * float(rw - 1)), 0, rw - 1); var py0: int = clampi(int(v * float(rh - 1)), 0, rh - 1)
	var pad: int = 5 if wide_clearance else 2; var max_r: float = 0.0
	for oy: int in [-pad, 0, pad]:
		for ox: int in [-pad, 0, pad]:
			max_r = maxf(max_r, river_img.get_pixel(clampi(px0 + ox, 0, rw - 1), clampi(py0 + oy, 0, rh - 1)).r)
	if max_r < (0.06 if wide_clearance else 0.12):
		return Vector2(u, v)
	for rad: int in range(pad + 2, 34 if wide_clearance else 22, 2):
		for d_i: int in range(16):
			var ang: float = float(d_i) * TAU / 16.0
			var tx: int = clampi(px0 + int(roundf(cos(ang) * float(rad))), pad + 1, rw - pad - 2)
			var ty: int = clampi(py0 + int(roundf(sin(ang) * float(rad))), pad + 1, rh - pad - 2)
			var lmax: float = 0.0
			for oy2: int in [-pad, 0, pad]:
				for ox2: int in [-pad, 0, pad]:
					lmax = maxf(lmax, river_img.get_pixel(tx + ox2, ty + oy2).r)
			if lmax < 0.04 and height_img != null and height_img.get_pixel(tx, ty).a > 0.9:
				return Vector2(float(tx) / float(rw - 1), float(ty) / float(rh - 1))
	return Vector2(u, v)

func _snap_to_coastal_shoreline(u: float, v: float) -> Vector2:
	if height_img == null:
		return Vector2(u, v)
	var hw: int = height_img.get_width(); var hh: int = height_img.get_height()
	var cur_y: float = sample_height_at_uv(u, v)
	if cur_y >= 0.25 and cur_y <= 0.85:
		return Vector2(u, v)
	var px0: int = clampi(int(u * float(hw - 1)), 2, hw - 3); var py0: int = clampi(int(v * float(hh - 1)), 2, hh - 3)
	for rad: int in range(2, 26, 2):
		for d_i: int in range(16):
			var ang: float = float(d_i) * TAU / 16.0
			var tu: float = float(clampi(px0 + int(roundf(cos(ang) * float(rad))), 2, hw - 3)) / float(hw - 1)
			var tv: float = float(clampi(py0 + int(roundf(sin(ang) * float(rad))), 2, hh - 3)) / float(hh - 1)
			var hy: float = sample_height_at_uv(tu, tv)
			if hy >= 0.22 and hy <= 0.88:
				return Vector2(tu, tv)
	return Vector2(u, v)

func _grade_settlement_albedo(node: Node, tint: Color, min_rough: float = 0.88) -> void:
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		if mi.mesh != null:
			for s_i: int in range(mi.mesh.get_surface_count()):
				var smat: Material = mi.get_active_material(s_i)
				if smat is BaseMaterial3D:
					var bm: BaseMaterial3D = smat.duplicate() as BaseMaterial3D
					bm.albedo_color = Color(bm.albedo_color.r * tint.r, bm.albedo_color.g * tint.g, bm.albedo_color.b * tint.b, 1.0)
					bm.roughness = maxf(bm.roughness, min_rough); bm.metallic = minf(bm.metallic, 0.12)
					mi.set_surface_override_material(s_i, bm)
	for c: Node in node.get_children():
		_grade_settlement_albedo(c, tint, min_rough)

func verify_krakens_reach_harbor() -> bool:
	var holder: Node = get_node_or_null("Settlements3D")
	var kr: Node3D = holder.get_node_or_null("Seat_krakens_reach") as Node3D if holder != null else null
	if kr == null or not kr.visible:
		return false
	var res: Dictionary = _WorldProps.compute_mesh_aabb(kr)
	if not bool(res["valid"]):
		return false
	var aabb: AABB = res["aabb"] as AABB
	return aabb.size.length() > 3.5 and (aabb.position.y + aabb.size.y) > 0.45

func _get_biome_settlement_prefab(prefab_name: String, target_span: float, sink_y: float = 0.22) -> Node3D:
	if not _biome_prefab_cache.has(prefab_name):
		var abs_p: String = ProjectSettings.globalize_path("res://assets_3d/settlements/%s.glb" % prefab_name)
		if FileAccess.file_exists(abs_p):
			var doc := GLTFDocument.new(); var state := GLTFState.new()
			if doc.append_from_file(abs_p, state) == OK:
				var gen: Node = doc.generate_scene(state)
				if gen is Node3D:
					_enforce_opaque_settlement_materials(gen); _biome_prefab_cache[prefab_name] = gen
	var proto: Node3D = _biome_prefab_cache.get(prefab_name, null) as Node3D
	if proto == null:
		return null
	var inst: Node3D = proto.duplicate() as Node3D; var wrapper := Node3D.new(); wrapper.add_child(inst)
	var res: Dictionary = _WorldProps.compute_mesh_aabb(inst)
	if bool(res["valid"]):
		var aabb: AABB = res["aabb"] as AABB; var sc: float = target_span / maxf(0.001, maxf(aabb.size.x, aabb.size.z))
		var c: Vector3 = aabb.get_center(); inst.scale = Vector3.ONE * sc
		var local_y: float = -aabb.position.y * sc - sink_y
		if prefab_name == "naval_harbor_with_docks":
			local_y = 0.0
		elif prefab_name == "village_hamlet":
			local_y = -0.12
		elif prefab_name == "imperial_capital_cathedral" or prefab_name == "river_capital_walled":
			local_y = -0.22
		inst.position = Vector3(-c.x * sc, local_y, -c.z * sc)
	return wrapper

func get_max_coastal_harbor_y_error() -> float:
	var holder: Node = get_node_or_null("Settlements3D")
	if holder == null:
		return 999.0
	var worst: float = 0.0
	for s: Variant in Vault.settlements:
		var sd: Dictionary = s as Dictionary; var sid: String = str(sd.get("id", ""))
		var u: float = float(sd.get("nx", 0.5)); var v: float = float(sd.get("ny", 0.5))
		if bool(_classify_settlement_biome_prefab(sd)["coastal"]):
			var seat: Node3D = holder.get_node_or_null("Seat_" + sid) as Node3D
			if seat != null:
				worst = maxf(worst, absf(seat.global_position.y - 0.12))
	return worst

func _classify_settlement_biome_prefab(s: Dictionary) -> Dictionary:
	var sid: String = str(s.get("id", "")).to_lower(); var sname: String = str(s.get("name", "")).to_lower()
	var stype: String = str(s.get("type", s.get("tier", ""))).to_lower(); var pol_id: String = str(s.get("polityId", "")).to_lower()
	var biome: String = str(s.get("biome", s.get("region", ""))).to_lower()
	var pop: int = int(s.get("population", 0)); var is_cap: bool = bool(s.get("isCapital", false))
	var is_port: bool = bool(s.get("isPort", false)) or sid.contains("hull") or sid.contains("kraken") or sname.contains("port") or sname.contains("harbor") or sname.contains("yard") or sname.contains("haven") or sname.contains("bay") or sname.contains("reach") or stype.contains("port") or stype.contains("naval")
	var is_steppe: bool = sid.contains("kara") or sname.contains("kuduk") or sid.contains("ordo") or sname.contains("tengir") or sid.contains("altai") or sname.contains("bazar") or sname.contains("bazaar") or biome.contains("steppe") or biome.contains("desert") or biome.contains("arid") or biome.contains("oasis") or pol_id.contains("khagan") or pol_id.contains("steppe") or pol_id.contains("qara")
	if is_port:
		return { "prefab": "naval_harbor_with_docks", "span": 8.4 if sid == "krakens_reach" else (5.6 if (is_cap or pop >= 40000) else 3.6), "foot": 5.6, "coastal": true, "steppe": false }
	if is_steppe:
		return { "prefab": "steppe_citadel", "span": 3.1 if is_cap else 2.3, "foot": 3.6, "coastal": false, "steppe": true }
	if sid == "cloudbridge_city":
		return { "prefab": "river_capital_walled", "span": 3.2, "foot": 3.8, "coastal": false, "steppe": false }
	if sid == "ironcrag_hold":
		return { "prefab": "alpine_keep", "span": 2.8, "foot": 3.0, "coastal": false, "steppe": false }
	if sid == "valedorn" or sid == "valedorn_city" or sid == "aurevannis":
		return { "prefab": "imperial_capital_cathedral", "span": 4.4, "foot": 5.2, "coastal": false, "steppe": false }
	if is_cap or pop >= 50000 or sid == "tiravel" or sid == "thornhall" or sid == "rimegard" or sid == "lumenhold":
		return { "prefab": "river_capital_walled", "span": 3.8 if (is_cap or pop >= 85000) else 3.0, "foot": 4.6, "coastal": false, "steppe": false }
	if stype.contains("fort") or stype.contains("keep") or stype.contains("watch") or sname.contains("watch") or sname.contains("fort") or sname.contains("keep") or sname.contains("bastion") or sname.contains("hold") or sname.contains("spire"):
		return { "prefab": "alpine_keep", "span": 1.25, "foot": 2.4, "coastal": false, "steppe": false }
	return { "prefab": "village_hamlet", "span": 1.75, "foot": 2.6, "coastal": false, "steppe": false }

func _build_settlements_3d() -> void:
	var holder := Node3D.new(); holder.name = "Settlements3D"; add_child(holder)
	_settlement_footprints.clear(); _steppe_zones.clear()
	for s: Variant in Vault.settlements:
		var sd: Dictionary = s as Dictionary
		var sid: String = str(sd.get("id", "")); var u: float = float(sd.get("nx", 0.5)); var v: float = float(sd.get("ny", 0.5))
		if sid != "blackthorne_keep" and sid != "greybridge":
			var nudged: Vector2 = _nudge_out_of_river(u, v, sid == "valedorn_city" or sid == "valedorn" or sid == "aurevannis")
			u = nudged.x; v = nudged.y
		var pos: Vector3 = uv_to_world(u, v); var is_cap: bool = bool(sd.get("isCapital", false))
		var pol_col: Color = Vault.get_polity_color(str(sd.get("polityId", ""))); var spec: Dictionary = _classify_settlement_biome_prefab(sd)
		if bool(spec["coastal"]):
			var shore_uv: Vector2 = _snap_to_coastal_shoreline(u, v); u = shore_uv.x; v = shore_uv.y; pos = uv_to_world(u, v)
			if sid == "krakens_reach":
				pos.z += 2.6
			pos.y = 0.14
		if bool(spec["steppe"]):
			_steppe_zones.append(pos)
		_settlement_positions[sid] = pos
		var cult_id: String = _WorldProps.resolve_settlement_culture(sd)
		_settlement_cultures[sid] = cult_id
		var cult_prof: Dictionary = _WorldProps.get_culture_profile(cult_id)

		var node := Node3D.new(); node.name = "Seat_" + sid; node.position = pos
		var yaw_deg: float = 0.0 if (sid in ["blackthorne_keep", "frostgate", "greybridge", "widows_notch", "krakens_reach"]) else float(abs(sid.hash()) % 360)
		node.rotation = Vector3(0.0, deg_to_rad(yaw_deg), 0.0); holder.add_child(node)
		var foot_rad: float = 5.4 if sid == "blackthorne_keep" else float(spec["foot"])
		_settlement_footprints.append({ "pos": pos, "rad": foot_rad })
		var slope_drop: float = maxf(0.0, pos.y - _sample_footprint_min_y(u, v, minf(2.2, foot_rad * 0.55)))
		var custom_glb: Node3D = null

		if sid == "blackthorne_keep":
			node.add_child(_make_crag(2.40, 3.85, maxf(5.4, slope_drop + 3.0), 0.14))
			custom_glb = _instantiate_glb_normalized("blackthorne-keep", 6.2, 0.34)
			if custom_glb != null:
				_enforce_opaque_settlement_materials(custom_glb)
			node.add_child(_WorldProps.make_woodsmoke_plume(Vector3(0.35, 1.65, -0.25)))
			var fire := _make_beacon_light(Color(1.0, 0.64, 0.28), 2.6, 9.0, 34.0, 14.0, Vector3(0.4, 2.2, 0.9))
			node.add_child(fire); _beacon_lights.append(fire)
		elif sid == "frostgate":
			node.add_child(_make_crag(1.18, 1.38, maxf(4.2, slope_drop + 3.0), 0.08))
			custom_glb = _instantiate_glb_normalized("frostgate-redoubt", 2.9, 0.42)
			if custom_glb != null:
				_enforce_opaque_settlement_materials(custom_glb); _grade_settlement_albedo(custom_glb, Color(0.46, 0.49, 0.56), 0.90)
			node.add_child(_WorldProps.make_woodsmoke_plume(Vector3(0.0, 1.25, 0.15)))
			var fire2 := _make_beacon_light(Color(1.0, 0.62, 0.28), 0.65, 3.4, 28.0, 12.0, Vector3(0.0, 1.3, 0.4))
			node.add_child(fire2); _beacon_lights.append(fire2)
		elif sid == "greybridge":
			node.add_child(_make_crag(0.50, 0.62, maxf(3.6, slope_drop + 2.8), -0.18))
			custom_glb = _instantiate_glb_normalized("greybridge-crossing", 2.3, 0.34)
			if custom_glb != null:
				_enforce_opaque_settlement_materials(custom_glb)
		elif sid == "widows_notch":
			node.add_child(_make_crag(1.05, 1.22, maxf(4.8, slope_drop + 3.4), 0.06))
			custom_glb = _instantiate_glb_normalized("widows-notch", 2.5, 0.44)
			if custom_glb != null:
				_enforce_opaque_settlement_materials(custom_glb)
		else:
			var is_coastal_seat: bool = bool(spec["coastal"])
			if not is_coastal_seat:
				node.position.y -= minf(0.24, slope_drop * 0.18 + 0.08)
			custom_glb = _get_biome_settlement_prefab(str(spec["prefab"]), float(spec["span"]), 0.0 if is_coastal_seat else 0.16)
			if custom_glb == null:
				custom_glb = _make_stylized_keep(pol_col, is_cap, slope_drop)
			custom_glb.scale *= cult_prof["scale"] as Vector3
			_grade_settlement_albedo(custom_glb, cult_prof["tint"] as Color, float(cult_prof["rough"]))
			var is_hero_seat: bool = sid in LANDMARK_HERO_SEAT_IDS
			_WorldProps.set_shadow_and_range_recursive(custom_glb, is_hero_seat, 0.0 if (is_cap or is_hero_seat) else 62.0)
			if is_cap:
				node.add_child(_make_beacon_light(Color(1.0, 0.78, 0.46), 1.15, 5.5, 28.0, 12.0, Vector3(0.0, 1.6, 0.0)))
			if sid in ["valedorn_city", "valedorn", "aurevannis"]:
				for ci: int in range(5):
					var c_ang: float = float(ci) * TAU / 5.0 + 0.4
					var sub_v: Node3D = _get_biome_settlement_prefab("village_hamlet", 1.55, 0.0)
					if sub_v != null:
						sub_v.position = Vector3(cos(c_ang) * 2.55, -0.08, sin(c_ang) * 2.55); sub_v.rotation.y = c_ang + PI * 0.5
						_WorldProps.set_shadow_and_range_recursive(sub_v, false, 88.0); node.add_child(sub_v)
		if custom_glb != null:
			if sid == "greybridge" or sid == "widows_notch":
				_WorldProps.set_shadow_and_range_recursive(custom_glb, true, 120.0)
			node.add_child(custom_glb)
		var landmark_instances: int = _LandmarkSilhouettes.build(node, sid)
		if landmark_instances > 0:
			node.set_meta("landmark_signature_instances", landmark_instances)
	for k: String in _biome_prefab_cache.keys():
		var pn: Node3D = _biome_prefab_cache[k] as Node3D
		if is_instance_valid(pn):
			pn.free()
	_biome_prefab_cache.clear()

func _make_beacon_light(col: Color, energy: float, rng: float, fade_b: float, fade_l: float, pos: Vector3) -> OmniLight3D:
	var lt := OmniLight3D.new(); lt.light_color = col; lt.light_energy = energy; lt.omni_range = rng
	lt.distance_fade_enabled = true; lt.distance_fade_begin = fade_b; lt.distance_fade_length = fade_l; lt.position = pos
	return lt

func get_world_party_sim() -> Node:
	return party_sim

func command_party_to_settlement(settlement_id: String) -> bool:
	return travel_controller.command_party_to_settlement(settlement_id) if travel_controller != null else false

func set_camera_follow_party(enabled: bool) -> void:
	party_follow_mode = enabled; CampaignState.party_follow_active = enabled

func capture_travel_motion_frame(step_frac: float) -> void:
	if travel_controller != null:
		travel_controller.capture_travel_motion_frame(step_frac); army_node = travel_controller.army_node

func has_three_lod_mounted_party() -> bool:
	return travel_controller != null and travel_controller.has_three_lod_mounted_party()

func _setup_camera_and_snow() -> void:
	camera_rig = Node3D.new(); camera_rig.name = "CameraRig"; add_child(camera_rig)
	camera = Camera3D.new(); camera.fov = 44.0; camera.near = 0.2; camera.far = 520.0
	var cam_attr := CameraAttributesPractical.new()
	cam_attr.dof_blur_far_enabled = false; cam_attr.dof_blur_near_enabled = false
	cam_attr.dof_blur_far_distance = 22.0; cam_attr.dof_blur_far_transition = 28.0; cam_attr.dof_blur_amount = 0.08
	_cam_attr = cam_attr; camera.attributes = cam_attr; camera_rig.add_child(camera)

	snow_particles = GPUParticles3D.new(); snow_particles.amount = 240; snow_particles.lifetime = 5.5
	var pmat := ParticleProcessMaterial.new(); pmat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	pmat.emission_box_extents = Vector3(24.0, 1.0, 24.0); pmat.direction = Vector3(0.25, -1.0, 0.15)
	pmat.initial_velocity_min = 2.4; pmat.initial_velocity_max = 4.2; pmat.gravity = Vector3(0.4, -0.8, 0.2)
	pmat.scale_min = 0.025; pmat.scale_max = 0.055; snow_particles.process_material = pmat
	var flake := QuadMesh.new(); flake.size = Vector2(0.06, 0.06)
	var fgrad := Gradient.new(); fgrad.offsets = PackedFloat32Array([0.0, 0.55, 1.0])
	fgrad.colors = PackedColorArray([Color(1, 1, 1, 0.72), Color(0.95, 0.97, 1, 0.35), Color(1, 1, 1, 0.0)])
	var ftex := GradientTexture2D.new(); ftex.gradient = fgrad; ftex.fill = GradientTexture2D.FILL_RADIAL
	ftex.fill_from = Vector2(0.5, 0.5); ftex.fill_to = Vector2(0.5, 0.0); ftex.width = 16; ftex.height = 16
	var fmat := StandardMaterial3D.new(); fmat.albedo_texture = ftex; fmat.albedo_color = Color(0.92, 0.95, 1.0, 0.85)
	fmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; fmat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	fmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; flake.material = fmat; snow_particles.draw_pass_1 = flake
	camera_rig.add_child(snow_particles); snow_particles.position = Vector3(0.0, 14.0, 0.0)

	weather_director = _WeatherDirectorScript.new(); weather_director.name = "WeatherSeasonDirector"; add_child(weather_director)
	weather_director.call("setup", _world_env, sun_light, _sky_mat, camera_rig, terrain_mat, snow_particles)
	if ocean_mat != null:
		planar_water = _PlanarWaterScript.attach_to_water(self, ocean_mat, 0.14, camera)
	var holder_w: Node = get_node_or_null("Settlements3D")
	if holder_w != null:
		for child_w: Node in holder_w.get_children():
			var settlement_id: String = child_w.name.trim_prefix("Seat_")
			weather_director.call("register_exterior_meshes", child_w, settlement_id in LANDMARK_HERO_SEAT_IDS)
	if army_node != null and is_instance_valid(army_node):
		weather_director.call("attach_cold_breath_emitter", army_node, Vector3(0.0, 1.45, 0.25))
		weather_director.call("register_exterior_meshes", army_node, false)
	_collect_world_particles(self)

func _collect_world_particles(n: Node) -> void:
	if n is GPUParticles3D:
		_world_particles.append(n as GPUParticles3D)
	for c: Node in n.get_children():
		_collect_world_particles(c)

func apply_graphics_profile(prof: Dictionary) -> void:
	var tier: int = int(prof.get("tier", 2)); var shadow_tier: int = int(prof.get("shadow_tier", 1))
	var p_ratio: float = clampf(float(prof.get("particle_ratio", 0.65)), 0.25, 1.0)
	_profile_tier = tier; _profile_volumetric_fog = (tier >= 3) and bool(prof.get("vol_fog", false)); _profile_dof = (tier >= 3) and bool(prof.get("dof", false))
	if _world_env != null:
		_world_env.ssao_enabled = (tier >= 3) and bool(prof.get("ssao", false)); _world_env.ssil_enabled = (tier >= 4) and bool(prof.get("ssil", false))
		_world_env.volumetric_fog_enabled = visible and _profile_volumetric_fog
		_world_env.volumetric_fog_density = 0.0052 * float(prof.get("vol_fog_scale", 1.0))
		_world_env.fog_density = 0.0024 if not _profile_volumetric_fog else 0.0020; _world_env.glow_enabled = (tier >= 3)
	if _cam_attr != null:
		_cam_attr.dof_blur_far_enabled = _profile_dof and title_orbit_mode; _cam_attr.dof_blur_near_enabled = false
	if sun_light != null:
		sun_light.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL if tier <= 2 else (DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS if tier == 3 else DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS)
		var shadow_dists: Array[float] = [44.0, 62.0, 185.0, 240.0]
		sun_light.directional_shadow_max_distance = shadow_dists[clampi(shadow_tier, 0, 3)]
	var holder_s: Node = get_node_or_null("Settlements3D")
	if holder_s != null:
		var non_hero_vis: float = 34.0 if tier <= 1 else (44.0 if tier == 2 else 74.0)
		for child_s: Node in holder_s.get_children():
			var sn: String = child_s.name
			if not (sn.trim_prefix("Seat_") in LANDMARK_HERO_SEAT_IDS):
				_WorldProps.set_shadow_and_range_recursive(child_s, false, non_hero_vis)
			elif tier <= 1 and sn != "Seat_blackthorne_keep":
				_WorldProps.set_shadow_and_range_recursive(child_s, false, 0.0)
	var terrain_n: MeshInstance3D = get_node_or_null("ContinentMesh3D") as MeshInstance3D
	if terrain_n != null:
		terrain_n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF if tier <= 2 else GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	if terrain_mat != null:
		terrain_mat.set_shader_parameter("use_pbr_normals", tier >= 3)
	var p_root: Node = get_node_or_null("NorthernPineForests3D")
	if p_root != null:
		for ch_p: Node in p_root.get_children():
			if ch_p is MultiMeshInstance3D:
				(ch_p as MultiMeshInstance3D).visibility_range_end = 62.0 if tier <= 2 else 110.0
	if _pine_forest_mmi != null:
		_pine_forest_mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF if tier <= 2 else GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	for gp: GPUParticles3D in _world_particles:
		if is_instance_valid(gp):
			gp.amount_ratio = p_ratio
	if weather_director != null:
		weather_director.call("set_particle_ratio", p_ratio)

func focus_settlement(settlement_id: String, instant: bool = false) -> void:
	if not _settlement_positions.has(settlement_id):
		return
	target_cam_pos = _settlement_positions[settlement_id] as Vector3; target_cam_dist = 11.8 if title_orbit_mode else 20.5
	if instant:
		_glide_active = false; cam_target = target_cam_pos; cam_dist = target_cam_dist
	else:
		_glide_start_pos = cam_target; _glide_start_dist = cam_dist; _glide_t = 0.0; _glide_active = true

func set_lens(mode: String) -> void:
	if terrain_mat == null or ocean_mat == null:
		return
	if _road_mat != null:
		_road_mat.set_shader_parameter("parchment_blend", 0.92 if mode == "parchment" else 0.0)
	match mode:
		"terrain":
			terrain_mat.set_shader_parameter("political_blend", 0.12); terrain_mat.set_shader_parameter("parchment_blend", 0.0); ocean_mat.set_shader_parameter("parchment_blend", 0.0)
		"political":
			terrain_mat.set_shader_parameter("political_blend", 0.62); terrain_mat.set_shader_parameter("parchment_blend", 0.0); ocean_mat.set_shader_parameter("parchment_blend", 0.0)
		"parchment":
			terrain_mat.set_shader_parameter("political_blend", 0.25); terrain_mat.set_shader_parameter("parchment_blend", 0.92); ocean_mat.set_shader_parameter("parchment_blend", 0.92)
		"winter":
			terrain_mat.set_shader_parameter("political_blend", 0.18); terrain_mat.set_shader_parameter("parchment_blend", 0.0); terrain_mat.set_shader_parameter("winter_amount", 0.92); ocean_mat.set_shader_parameter("parchment_blend", 0.0)

func _unhandled_input(event: InputEvent) -> void:
	if title_orbit_mode or not visible:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_F:
			party_follow_mode = not party_follow_mode; CampaignState.party_follow_active = party_follow_mode
			CampaignState.add_chronicle("Campaign camera locked to Eldar & Mortuus." if party_follow_mode else "Campaign camera freed for strategic pan.")
		elif event.keycode == KEY_HOME and army_node != null:
			target_cam_pos = Vector3(army_node.position.x, 0.0, army_node.position.z); target_cam_dist = 18.0
	if event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP and event.pressed:
			target_cam_dist = clampf(target_cam_dist * 0.86, 9.0, 155.0)
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN and event.pressed:
			target_cam_dist = clampf(target_cam_dist * 1.15, 9.0, 155.0)
		elif event.button_index == MOUSE_BUTTON_MIDDLE:
			_dragging_rot = event.pressed
		elif event.button_index == MOUSE_BUTTON_LEFT:
			if event.pressed:
				_lmb_down_pos = event.position
				var hit_party: Dictionary = _pick_nearest_world_party(event.position)
				if not hit_party.is_empty():
					party_encounter_clicked.emit(hit_party)
				else:
					var hit: String = _pick_nearest_settlement(event.position)
					if not hit.is_empty():
						party_follow_mode = false; settlement_clicked.emit(hit)
					else:
						_dragging_pan = true; _glide_active = false; party_follow_mode = false
			else:
				var was_click: bool = _dragging_pan and event.position.distance_to(_lmb_down_pos) < 7.0
				_dragging_pan = false
				if was_click:
					_command_click_to_ride_terrain(event.position)
		elif event.button_index == MOUSE_BUTTON_RIGHT and event.pressed:
			var hit_r: String = _pick_nearest_settlement(event.position)
			if not hit_r.is_empty():
				settlement_right_clicked.emit(hit_r)
			else:
				_command_click_to_ride_terrain(event.position)
	elif event is InputEventMouseMotion:
		if _dragging_pan:
			_glide_active = false; var pan_scale: float = cam_dist * 0.0018
			var right: Vector3 = camera.global_transform.basis.x; var fwd: Vector3 = Vector3(-right.z, 0.0, right.x).normalized()
			target_cam_pos -= right * event.relative.x * pan_scale; target_cam_pos -= fwd * event.relative.y * pan_scale
		elif _dragging_rot:
			target_cam_yaw -= event.relative.x * 0.005

func _command_click_to_ride_terrain(screen_pos: Vector2) -> void:
	if camera == null:
		return
	var ray_o: Vector3 = camera.project_ray_origin(screen_pos); var ray_d: Vector3 = camera.project_ray_normal(screen_pos)
	if absf(ray_d.y) < 0.001:
		return
	var t_hit: float = (maxf(0.4, cam_target.y) - ray_o.y) / ray_d.y
	if t_hit <= 0.0 or t_hit > 420.0:
		return
	var hit_p: Vector3 = ray_o + ray_d * t_hit; var best_sid: String = ""; var best_d2: float = 999999.0
	for sid_v: Variant in _settlement_positions.keys():
		var sid: String = str(sid_v)
		if sid == CampaignState.player_location_id:
			continue
		var sp: Vector3 = _settlement_positions[sid] as Vector3; var d2: float = Vector2(sp.x - hit_p.x, sp.z - hit_p.z).length_squared()
		if d2 < best_d2:
			best_d2 = d2; best_sid = sid
	if not best_sid.is_empty() and best_d2 < 36.0 * 36.0:
		terrain_march_clicked.emit(); CampaignState.command_march_to(best_sid)

func _pick_nearest_world_party(screen_pos: Vector2) -> Dictionary:
	return party_sim.pick_nearest_party(camera, screen_pos) if party_sim != null else {}

func _pick_nearest_settlement(screen_pos: Vector2) -> String:
	var best_id: String = ""; var best_d: float = 44.0
	for sid_v: Variant in _settlement_positions.keys():
		var sid: String = str(sid_v); var wp: Vector3 = _settlement_positions[sid] as Vector3
		if camera.is_position_behind(wp):
			continue
		var d: float = camera.unproject_position(wp + Vector3(0.0, 1.2, 0.0)).distance_to(screen_pos)
		if d < best_d:
			best_d = d; best_id = sid
	return best_id

func _notification(what: int) -> void:
	if what == NOTIFICATION_VISIBILITY_CHANGED and _world_env != null:
		_world_env.volumetric_fog_enabled = visible and _profile_volumetric_fog; _world_env.fog_enabled = visible
		for gp: GPUParticles3D in _world_particles:
			if is_instance_valid(gp):
				if gp == snow_particles:
					gp.visible = visible; gp.emitting = visible and (cam_dist < 58.0) and (cam_target.z < 12.0 or CampaignState.is_winter)
				else:
					gp.emitting = visible

func _is_ocean_water_at_world(wp: Vector3) -> bool:
	if height_img == null:
		return false
	return height_img.get_pixel(clampi(int(clampf(wp.x / WORLD_W + 0.5, 0.0, 1.0) * float(height_img.get_width() - 1)), 0, height_img.get_width() - 1), clampi(int(clampf(wp.z / WORLD_H + 0.5, 0.0, 1.0) * float(height_img.get_height() - 1)), 0, height_img.get_height() - 1)).a < 0.55

func get_active_route_mesh_count() -> int:
	return travel_controller.get_active_route_mesh_count() if travel_controller != null else 0

func verify_alpine_keep_solid() -> bool:
	var inst: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/settlements/alpine_keep.glb")
	if inst == null:
		return false
	var res: Dictionary = _WorldProps.compute_mesh_aabb(inst); var mesh_cnt: int = 0; var stack: Array[Node] = [inst]
	while not stack.is_empty():
		var c: Node = stack.pop_back() as Node
		if c is MeshInstance3D and (c as MeshInstance3D).mesh != null:
			mesh_cnt += 1
		for ch: Node in c.get_children():
			stack.append(ch)
	inst.free()
	if not bool(res["valid"]) or mesh_cnt <= 0:
		return false
	var sz: Vector3 = (res["aabb"] as AABB).size
	return sz.y > 1.2 and sz.x > 0.8

func _process(delta: float) -> void:
	if not visible:
		return
	var t_ms: int = Time.get_ticks_msec(); var t: float = float(t_ms) * 0.001
	for i: int in range(_beacon_lights.size()):
		var light: OmniLight3D = _beacon_lights[i] as OmniLight3D
		light.light_energy = (2.8 if i == 0 else 1.8) + sin(t * 5.2 + float(i)) * 0.38
	if weather_director != null:
		weather_director.call("update_weather", delta, cam_dist, cam_target.z, visible)
	elif sun_light != null and _sky_mat != null and _world_env != null:
		var hr: float = float(CampaignState.hour_of_day); var day_f: float = clampf(sin(clampf((hr - 4.0) / 16.0, 0.0, 1.0) * PI), 0.12, 1.0)
		var dusk_t: float = clampf(1.0 - absf(hr - 18.0) / 4.0, 0.0, 1.0); var lp: float = 1.0 - exp(-delta * 2.5)
		sun_light.light_color = sun_light.light_color.lerp(Color(0.55, 0.66, 0.88).lerp(Color(1.0, 0.92, 0.78), day_f).lerp(Color(1.0, 0.66, 0.42), dusk_t * 0.65), lp)
		sun_light.light_energy = lerpf(sun_light.light_energy, lerpf(0.68, 1.58, day_f), lp)
		_sky_mat.sky_horizon_color = _sky_mat.sky_horizon_color.lerp(Color(0.24, 0.30, 0.40).lerp(Color(0.64, 0.70, 0.76), day_f).lerp(Color(0.68, 0.48, 0.38), dusk_t * 0.55), lp)
		_world_env.fog_light_color = _sky_mat.sky_horizon_color * 0.88
	if _selection_ring != null:
		var sel_id: String = CampaignState.selected_settlement_id
		if not title_orbit_mode and _inspector_occluder_rect.size.x > 10.0 and _settlement_positions.has(sel_id):
			_selection_ring.visible = true; _selection_ring.position = (_settlement_positions[sel_id] as Vector3) + Vector3(0.0, 0.4, 0.0); _selection_ring.rotation.y = t * 0.35
		else:
			_selection_ring.visible = false
	if _raven_mmi != null and _raven_mmi.multimesh != null and (t_ms - _last_raven_tick_ms >= 33):
		_last_raven_tick_ms = t_ms
		if _raven_mmi.physics_interpolation_mode != Node.PHYSICS_INTERPOLATION_MODE_OFF:
			_raven_mmi.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
		var mm: MultiMesh = _raven_mmi.multimesh; _cached_cam_wp = camera.global_position if camera != null else Vector3(0.0, 30.0, 30.0)
		for i: int in range(_raven_orbits.size()):
			var o: Dictionary = _raven_orbits[i]; var ang: float = float(o["phase"]) + t * float(o["spd"]); var rad: float = float(o["rad"]); var ctr: Vector3 = o["center"] as Vector3
			var pos_b := Vector3(ctr.x + cos(ang) * rad, minf(ctr.y + sin(ang * 2.0) * 0.35, _cached_cam_wp.y - 4.5), ctr.z + sin(ang) * rad)
			if pos_b.distance_to(_cached_cam_wp) < 25.0 or title_orbit_mode:
				mm.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ZERO), pos_b)); continue
			var sc_b: float = float(o["sc"])
			mm.set_instance_transform(i, Transform3D(Basis.looking_at(Vector3(-sin(ang), 0.0, cos(ang)).normalized(), Vector3.UP).scaled(Vector3(sc_b, sc_b * (0.78 + 0.28 * sin(t * 7.5 + float(i))), sc_b)), pos_b))
	if party_sim != null:
		party_sim.step_simulation(delta * float(maxi(0, CampaignState.speed)) if CampaignState.speed > 0 else 0.0, army_node.position if army_node != null else Vector3.ZERO, (not title_orbit_mode) and (not GameSettings._is_automated_cli()) and CampaignState.speed > 0)
		party_sim.visible = not title_orbit_mode
	if terrain_mat != null and absf(CampaignState.winter_blend - _last_winter_applied) > 0.002:
		_last_winter_applied = CampaignState.winter_blend; terrain_mat.set_shader_parameter("winter_amount", CampaignState.winter_blend)
	if travel_controller != null:
		travel_controller.update_travel(delta, title_orbit_mode, cam_dist); army_node = travel_controller.army_node
	if war_indicators != null:
		war_indicators.call("update_indicators", delta, army_node, CampaignState.black_banner_active, visible and not title_orbit_mode)
	if planar_water != null:
		planar_water.call("update_reflection", camera)
	if camera != null and camera.attributes is CameraAttributesPractical:
		(camera.attributes as CameraAttributesPractical).dof_blur_far_enabled = title_orbit_mode and _profile_dof
		(camera.attributes as CameraAttributesPractical).dof_blur_near_enabled = false
	if title_orbit_mode:
		target_cam_yaw += delta * 0.045; target_cam_dist = 14.2; cam_pitch = -0.30
	else:
		var move := Vector3(float(Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT)) - float(Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT)), 0.0, float(Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN)) - float(Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP)))
		if Input.is_key_pressed(KEY_Q):
			target_cam_yaw += delta * 1.25 * GameSettings.camera_sensitivity
		if Input.is_key_pressed(KEY_E):
			target_cam_yaw -= delta * 1.25 * GameSettings.camera_sensitivity
		if move.length() > 0.01:
			_glide_active = false; party_follow_mode = false; target_cam_pos += move.normalized().rotated(Vector3.UP, cam_yaw) * cam_dist * 0.85 * delta
		elif party_follow_mode and army_node != null:
			_glide_active = false; target_cam_pos = Vector3(army_node.position.x, 0.0, army_node.position.z)
		target_cam_pos.x = clampf(target_cam_pos.x, -WORLD_W * 0.48, WORLD_W * 0.48); target_cam_pos.z = clampf(target_cam_pos.z, -WORLD_H * 0.48, WORLD_H * 0.48)
		cam_pitch = lerpf(-0.30, -1.18, pow(clampf((cam_dist - 9.0) / 125.0, 0.0, 1.0), 0.82))
	if _glide_active:
		_glide_t = minf(1.0, _glide_t + delta / maxf(0.1, _glide_duration)); var eo: float = 1.0 - pow(1.0 - _glide_t, 3.0)
		cam_target = _glide_start_pos.lerp(target_cam_pos, eo); cam_dist = lerpf(_glide_start_dist, target_cam_dist, eo)
		if _glide_t >= 1.0:
			_glide_active = false
	else:
		var damp: float = 1.0 - exp(-delta * 7.5); cam_target = cam_target.lerp(target_cam_pos, damp); cam_dist = lerpf(cam_dist, target_cam_dist, damp)
	cam_yaw = lerpf(cam_yaw, target_cam_yaw, 1.0 - exp(-delta * 7.5)); camera_rig.position = cam_target
	camera.position = Vector3(0.0, sin(-cam_pitch) * cam_dist, cos(-cam_pitch) * cam_dist).rotated(Vector3.UP, cam_yaw)
	camera.look_at(cam_target + (Vector3(-2.35, 1.05, 0.0).rotated(Vector3.UP, cam_yaw) if title_orbit_mode else Vector3(0.0, 1.0, 0.0)), Vector3.UP)
	if weather_director == null:
		snow_particles.emitting = (cam_dist < 42.0) and (cam_target.z < 12.0 or CampaignState.is_winter)
	if _valley_mist_particles != null and is_instance_valid(_valley_mist_particles):
		_valley_mist_particles.emitting = visible and (not title_orbit_mode) and (_profile_tier >= 2) and (cam_dist < 48.0)
	if t_ms - _last_label_tick_ms >= 33:
		_last_label_tick_ms = t_ms; _update_screen_labels()

func bind_labels_layer(ctrl: Control) -> void:
	labels_layer = ctrl
	if settlement_markers != null:
		settlement_markers.bind_labels_layer(ctrl, Vault.settlements)

func set_inspector_occluder_rect(r: Rect2) -> void:
	_inspector_occluder_rect = r
	if settlement_markers != null:
		settlement_markers.set_inspector_occluder_rect(r)

func _exit_tree() -> void:
	if planar_water != null and is_instance_valid(planar_water) and planar_water.has_method("shutdown"):
		planar_water.call("shutdown")
	planar_water = null

func get_spline_sdf_resolution() -> Vector2i:
	var sdf_abs: String = ProjectSettings.globalize_path("res://assets/textures/world_spline_sdf.png")
	if not FileAccess.file_exists(sdf_abs):
		return Vector2i.ZERO
	var img: Image = Image.load_from_file(sdf_abs)
	return Vector2i(img.get_width(), img.get_height()) if img != null else Vector2i.ZERO

func get_settlement_culture_map() -> Dictionary:
	return _settlement_cultures.duplicate()

func _update_screen_labels() -> void:
	if settlement_markers == null or labels_layer == null or camera == null:
		return
	settlement_markers.update_labels(camera, get_viewport().get_visible_rect().size, title_orbit_mode, cam_dist, _settlement_positions, army_node, party_sim)
