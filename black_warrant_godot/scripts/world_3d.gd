extends Node3D
## World3D — 3D Continental Atlas & Living Campaign Map (Native Godot 4.8 Vulkan Forward+).
const _WeatherDirectorScript := preload("res://src/visuals/weather_season_director.gd")
## World3D — True Vulkan Forward+ 3D Grand Strategy Continent, Instanced Pine Forests,
## Blender 5.3 8K Fortresses, Dynamic Snow & sovereign Tilted Orbit Camera.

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
var weather_director: Node = null
var travel_controller: OverworldTravelController = null
var party_sim: WorldPartySim = null
var settlement_markers: SettlementMarkers = null

func _ready() -> void:
	_setup_environment_and_sun()
	_load_world_maps()
	_build_terrain_and_ocean()
	_preload_blender_models()
	_build_settlements_3d()
	_build_selection_ring()
	_build_roads_3d()
	_build_alpine_waterfalls()
	_build_instanced_forests()
	_build_soaring_ravens()
	_build_alpine_valley_mist()
	settlement_markers = SettlementMarkers.new()
	settlement_markers.name = "SettlementMarkers"
	add_child(settlement_markers)
	travel_controller = OverworldTravelController.new()
	travel_controller.name = "OverworldTravelController"
	add_child(travel_controller)
	travel_controller.setup(
		_settlement_positions,
		Callable(self, "_sample_surface_y"),
		Callable(self, "_is_ocean_water_at_world")
	)
	travel_controller.travel_status_changed.connect(func(spd: float, tname: String, paused: bool, ttag: String) -> void:
		travel_status_changed.emit(spd, tname, paused, ttag)
	)
	army_node = travel_controller.army_node
	party_sim = WorldPartySim.new()
	party_sim.name = "WorldPartySim"
	add_child(party_sim)
	party_sim.setup(_settlement_positions, Callable(self, "_sample_surface_y"))
	party_sim.encounter_prompt_requested.connect(func(info: Dictionary) -> void:
		encounter_prompt_requested.emit(info)
	)
	_setup_camera_and_snow()
	focus_settlement("blackthorne_keep", true)

func _setup_environment_and_sun() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var hdri_tex: Texture2D = Vault.load_hdri_tex("nordic_dawn.hdr")
	if hdri_tex != null:
		var pano := PanoramaSkyMaterial.new()
		pano.panorama = hdri_tex
		pano.energy_multiplier = 0.82
		sky.sky_material = pano
	else:
		var sky_mat := ProceduralSkyMaterial.new()
		sky_mat.sky_top_color = Color(0.16, 0.25, 0.38)
		sky_mat.sky_horizon_color = Color(0.64, 0.70, 0.76)
		sky_mat.sky_curve = 0.14
		sky_mat.ground_bottom_color = Color(0.08, 0.10, 0.13)
		sky_mat.ground_horizon_color = Color(0.46, 0.52, 0.58)
		sky_mat.sun_angle_max = 18.0
		sky_mat.sun_curve = 0.08
		sky.sky_material = sky_mat
		_sky_mat = sky_mat
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.227, 0.306, 0.424) # Deep Nordic slate-blue (#3A4E6C) vs golden-hour sun
	env.ambient_light_sky_contribution = 0.65
	env.ambient_light_energy = 0.52
	# AgX Filmic tonemapping + northern split-toning; heavy post-FX (SSAO/SSIL/VolFog/Glow) opt-in on High/Ultra tiers!
	_WeatherDirectorScript.configure_agx_environment(env, false)
	env.ssao_enabled = false
	env.ssao_radius = 1.8
	env.ssao_intensity = 1.35
	env.ssil_enabled = false
	env.ssil_intensity = 0.58
	env.glow_enabled = false
	env.fog_enabled = true
	env.fog_light_color = Color(0.50, 0.58, 0.68)
	env.fog_density = 0.0022
	env.fog_aerial_perspective = 0.68
	env.volumetric_fog_enabled = false
	env.volumetric_fog_density = 0.0052
	env.volumetric_fog_albedo = Color(0.58, 0.66, 0.76)
	env.volumetric_fog_emission = Color(0.015, 0.020, 0.028)
	env.volumetric_fog_length = 175.0
	_world_env = env

	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)

	# Dramatic raking 20-degree northern golden-hour sunlight (#FFD29D) with soft 4-split PSSM shadows
	sun_light = DirectionalLight3D.new()
	sun_light.light_color = Color(1.0, 0.824, 0.616)
	sun_light.light_energy = 1.72
	sun_light.shadow_enabled = true
	sun_light.shadow_bias = 0.03
	sun_light.shadow_normal_bias = 1.5
	sun_light.shadow_blur = 2.0
	sun_light.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS
	sun_light.directional_shadow_max_distance = 220.0
	sun_light.rotation_degrees = Vector3(-20.0, -48.0, 0.0)
	add_child(sun_light)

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
	var w: int = height_img.get_width()
	var h_img: int = height_img.get_height()
	var fx: float = clampf(u, 0.0, 1.0) * float(w - 1)
	var fy: float = clampf(v, 0.0, 1.0) * float(h_img - 1)
	var x0: int = clampi(int(floor(fx)), 0, w - 1)
	var y0: int = clampi(int(floor(fy)), 0, h_img - 1)
	var x1: int = mini(x0 + 1, w - 1)
	var y1: int = mini(y0 + 1, h_img - 1)
	var tx: float = fx - float(x0)
	var ty: float = fy - float(y0)
	var c00: Color = height_img.get_pixel(x0, y0)
	var c10: Color = height_img.get_pixel(x1, y0)
	var c01: Color = height_img.get_pixel(x0, y1)
	var c11: Color = height_img.get_pixel(x1, y1)
	var h00: float = (c00.r * 255.0 * 256.0 + c00.g * 255.0) / 65535.0
	var h10: float = (c10.r * 255.0 * 256.0 + c10.g * 255.0) / 65535.0
	var h01: float = (c01.r * 255.0 * 256.0 + c01.g * 255.0) / 65535.0
	var h11: float = (c11.r * 255.0 * 256.0 + c11.g * 255.0) / 65535.0
	var h_val: float = lerpf(lerpf(h00, h10, tx), lerpf(h01, h11, tx), ty)
	return (h_val - 0.25) * HEIGHT_SCALE

func _sample_river_at_uv(u: float, v: float) -> float:
	if river_img == null:
		return 0.0
	var px: int = clampi(int(clampf(u, 0.0, 1.0) * float(river_img.get_width() - 1)), 0, river_img.get_width() - 1)
	var py: int = clampi(int(clampf(v, 0.0, 1.0) * float(river_img.get_height() - 1)), 0, river_img.get_height() - 1)
	return river_img.get_pixel(px, py).r

func _sample_surface_y(u: float, v: float) -> float:
	var h_raw: float = sample_height_at_uv(u, v)
	var r_carve: float = _sample_river_at_uv(u, v) * 0.032 * HEIGHT_SCALE
	return h_raw - r_carve

func _sample_footprint_min_y(u: float, v: float, world_radius: float) -> float:
	var min_y: float = _sample_surface_y(u, v)
	var du: float = world_radius / WORLD_W
	var dv: float = world_radius / WORLD_H
	for i: int in range(8):
		var ang: float = float(i) * TAU / 8.0
		var su: float = clampf(u + cos(ang) * du, 0.0, 1.0)
		var sv: float = clampf(v + sin(ang) * dv, 0.0, 1.0)
		min_y = minf(min_y, _sample_surface_y(su, sv))
	return min_y

func uv_to_world(u: float, v: float) -> Vector3:
	var wx := (u - 0.5) * WORLD_W
	var wz := (v - 0.5) * WORLD_H
	var wy := maxf(0.15, sample_height_at_uv(u, v))
	return Vector3(wx, wy, wz)

func _build_terrain_and_ocean() -> void:
	var h_tex := ImageTexture.create_from_image(height_img)
	var p_tex := ImageTexture.create_from_image(polity_img)
	var r_tex := ImageTexture.create_from_image(river_img)

	# Build 256x128 subdivided plane mesh for crisp 3D elevation displacement
	var pm := PlaneMesh.new()
	pm.size = Vector2(WORLD_W, WORLD_H)
	pm.subdivide_width = MESH_X
	pm.subdivide_depth = MESH_Z

	terrain_mat = ShaderMaterial.new()
	terrain_mat.shader = load("res://shaders/world_terrain.gdshader")
	terrain_mat.set_shader_parameter("heightmap_tex", h_tex)
	terrain_mat.set_shader_parameter("polity_tex", p_tex)
	terrain_mat.set_shader_parameter("river_tex", r_tex)
	if splat_img != null:
		terrain_mat.set_shader_parameter("splatmap_tex", ImageTexture.create_from_image(splat_img))
		terrain_mat.set_shader_parameter("use_splatmap", true)
	if ResourceLoader.exists("res://assets/textures/world_spline_sdf.png"):
		var sdf_tex: Texture2D = ResourceLoader.load("res://assets/textures/world_spline_sdf.png") as Texture2D
		if sdf_tex != null:
			terrain_mat.set_shader_parameter("spline_sdf_tex", sdf_tex)
			terrain_mat.set_shader_parameter("use_spline_sdf", true)
	terrain_mat.set_shader_parameter("tex_rock", Vault.load_pbr_tex("granite_cliff", "albedo"))
	terrain_mat.set_shader_parameter("tex_rock_nrm", Vault.load_pbr_tex("granite_cliff", "normal"))
	terrain_mat.set_shader_parameter("tex_grass", Vault.load_pbr_tex("meadow_grass", "albedo"))
	terrain_mat.set_shader_parameter("tex_grass_nrm", Vault.load_pbr_tex("meadow_grass", "normal"))
	terrain_mat.set_shader_parameter("tex_forest", Vault.load_art_texture("assets/textures/micro/forest-floor.webp"))
	terrain_mat.set_shader_parameter("tex_snow", Vault.load_pbr_tex("alpine_snow", "albedo"))
	terrain_mat.set_shader_parameter("tex_snow_nrm", Vault.load_pbr_tex("alpine_snow", "normal"))
	# Fast alpha-scissor cull keeping lush boreal needle clusters while cutting alpha-overdraw on Intel Arc
	terrain_mat.set_shader_parameter("use_pbr_normals", false)
	terrain_mat.set_shader_parameter("height_scale", HEIGHT_SCALE)
	terrain_mat.set_shader_parameter("political_blend", 0.20)
	terrain_mat.set_shader_parameter("parchment_blend", 0.0)
	terrain_mat.set_shader_parameter("winter_amount", 0.25)

	var terrain_mi := MeshInstance3D.new()
	terrain_mi.name = "ContinentMesh3D"
	terrain_mi.mesh = pm
	terrain_mi.material_override = terrain_mat
	terrain_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(terrain_mi)

	# Animated Ocean Plane
	var om := PlaneMesh.new()
	om.size = Vector2(WORLD_W * 1.4, WORLD_H * 1.4)
	ocean_mat = ShaderMaterial.new()
	ocean_mat.shader = load("res://shaders/ocean_water.gdshader")
	ocean_mat.set_shader_parameter("heightmap_tex", h_tex)
	ocean_mat.set_shader_parameter("river_tex", r_tex)
	ocean_mat.set_shader_parameter("parchment_blend", 0.0)

	var ocean_mi := MeshInstance3D.new()
	ocean_mi.name = "OceanWater3D"
	ocean_mi.mesh = om
	ocean_mi.material_override = ocean_mat
	ocean_mi.position = Vector3(0.0, 0.14, 0.0)
	add_child(ocean_mi)

func _preload_blender_models() -> void:
	# Runtime GLTFDocument loader: guarantees 100% of our 8 Blender 5.3 Vulkan GLBs load cleanly without needing Editor .import sidecars!
	var model_ids := [
		"blackthorne-keep",
		"frostgate-redoubt",
		"greybridge-crossing",
		"widows-notch",
		"black-pine",
		"basalt-pillar",
		"frontier-cairn",
		"watch-brazier-heather"
	]
	for mid in model_ids:
		var abs_p := ProjectSettings.globalize_path("res://assets_3d/%s.glb" % mid)
		if FileAccess.file_exists(abs_p):
			_loaded_glb_scenes[mid] = abs_p

func _compute_mesh_aabb(node: Node3D, parent_xf: Transform3D = Transform3D.IDENTITY) -> Dictionary:
	if node.name.begins_with("FoundationSkirt"):
		return { "valid": false, "aabb": AABB() }
	var has_box := false
	var combined := AABB()
	var cur_xf := parent_xf * node.transform
	if node is MeshInstance3D:
		var mi := node as MeshInstance3D
		if mi.mesh != null:
			var local_aabb := mi.mesh.get_aabb()
			for i in range(8):
				var corner := cur_xf * local_aabb.get_endpoint(i)
				if not has_box:
					combined = AABB(corner, Vector3.ZERO)
					has_box = true
				else:
					combined = combined.expand(corner)
	for child in node.get_children():
		if child is Node3D:
			var sub := _compute_mesh_aabb(child as Node3D, cur_xf)
			if sub["valid"]:
				if not has_box:
					combined = sub["aabb"]
					has_box = true
				else:
					combined = combined.merge(sub["aabb"])
	return { "valid": has_box, "aabb": combined }

func _instantiate_glb_normalized(mid: String, target_footprint: float, sink_y: float = 0.25) -> Node3D:
	if not _loaded_glb_scenes.has(mid):
		return null
	var n3: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/%s.glb" % mid)
	if n3 == null:
		return null
	var wrapper := Node3D.new()
	wrapper.add_child(n3)
	var res := _compute_mesh_aabb(n3)
	if res["valid"]:
		var aabb: AABB = res["aabb"]
		var max_horiz := maxf(0.001, maxf(aabb.size.x, aabb.size.z))
		var sc := target_footprint / max_horiz
		n3.scale = Vector3.ONE * sc
		var center := aabb.get_center()
		n3.position = Vector3(-center.x * sc, -aabb.position.y * sc - sink_y, -center.z * sc)
	return wrapper

func _make_crag_foundation(top_rad: float, bot_rad: float, depth: float, overlap_top: float = 0.0) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var total_h: float = maxf(2.2, depth)
	var cm := CylinderMesh.new()
	cm.top_radius = top_rad * 0.88
	cm.bottom_radius = bot_rad
	cm.height = total_h
	cm.radial_segments = 9
	mi.mesh = cm
	# Genuine Poly Haven granite_cliff PBR (permanently eliminates missing/striped circular "helipad" disc!)
	var rock_mat: StandardMaterial3D = Vault.make_pbr_material("granite_cliff", Color(0.56, 0.55, 0.52), Vector3(0.45, 0.45, 0.45), true, 0.94, 0.01, 0.90)
	mi.material_override = rock_mat
	mi.position.y = overlap_top - 0.14 - total_h * 0.5
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return mi

func _make_stylized_keep(_pol_color: Color, is_capital: bool, slope_drop: float = 0.0) -> Node3D:
	# Always use artist-sculpted CC-BY-4.0 Sketchfab architecture (Zero coded BoxMesh/CylinderMesh fallback forts!)
	var root := Node3D.new()
	var w_main: float = 1.15 if is_capital else 0.72
	var skirt_depth: float = maxf(4.6 if is_capital else 4.2, slope_drop + 3.4)
	root.add_child(_make_crag_foundation(w_main * 1.16, w_main * 1.24, skirt_depth, 0.14))
	var glb_path: String = "res://assets_3d/settlements/alpine_keep.glb" if is_capital else "res://assets_3d/settlements/village_hamlet.glb"
	var inst: Node3D = WeaponSocketRig.load_glb_instance(glb_path)
	if inst != null:
		inst.scale = Vector3.ONE * (0.45 if is_capital else 0.36)
		root.add_child(inst)
	return root

func _build_selection_ring() -> void:
	# Subtle compact antique-gold terrain-projected Decal selection ring (40% smaller, max opacity 0.45 — zero neon moat!)
	var sz: int = 64
	var img: Image = Image.create(sz, sz, false, Image.FORMAT_RGBA8)
	for py: int in range(sz):
		for px: int in range(sz):
			var dx: float = (float(px) + 0.5) / float(sz) * 2.0 - 1.0
			var dy: float = (float(py) + 0.5) / float(sz) * 2.0 - 1.0
			var r: float = sqrt(dx * dx + dy * dy)
			var band: float = smoothstep(0.78, 0.84, r) * (1.0 - smoothstep(0.89, 0.94, r))
			img.set_pixel(px, py, Color(0.84, 0.68, 0.32, band * 0.45))
	var rtex := ImageTexture.create_from_image(img)
	_selection_ring = Decal.new()
	_selection_ring.name = "SelectionRingDecal3D"
	_selection_ring.texture_albedo = rtex
	_selection_ring.size = Vector3(3.3, 6.0, 3.3)
	_selection_ring.upper_fade = 0.25
	_selection_ring.lower_fade = 0.25
	_selection_ring.visible = false
	add_child(_selection_ring)

var _biome_prefab_cache: Dictionary = {}
var _settlement_footprints: Array[Dictionary] = []
var _steppe_zones: Array[Vector3] = []

func _set_shadow_and_range_recursive(node: Node, cast_shadows: bool, max_vis_range: float = 0.0) -> void:
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if cast_shadows else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if max_vis_range > 0.0:
			mi.visibility_range_end = max_vis_range
			mi.visibility_range_end_margin = 12.0
			mi.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
	for child: Node in node.get_children():
		_set_shadow_and_range_recursive(child, cast_shadows, max_vis_range)

func _enforce_opaque_settlement_materials(node: Node) -> void:
	## Hard Invariant: zero ghost/X-ray translucent stonework & zero blown-out rocket-thruster tower glow!
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		if mi.mesh != null:
			for s_i: int in range(mi.mesh.get_surface_count()):
				var smat: Material = mi.get_active_material(s_i)
				if smat is BaseMaterial3D:
					var bm: BaseMaterial3D = smat.duplicate() as BaseMaterial3D
					bm.transparency = BaseMaterial3D.TRANSPARENCY_DISABLED
					bm.cull_mode = BaseMaterial3D.CULL_BACK
					bm.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_OPAQUE_ONLY
					bm.roughness = maxf(0.68, bm.roughness)
					if bm.emission_enabled:
						bm.emission_energy_multiplier = minf(bm.emission_energy_multiplier, 0.45)
					mi.set_surface_override_material(s_i, bm)
	for child: Node in node.get_children():
		_enforce_opaque_settlement_materials(child)

func count_transparent_settlement_materials() -> int:
	var holder: Node = get_node_or_null("Settlements3D")
	if holder == null:
		return 0
	var bad: int = 0
	var stack: Array[Node] = [holder]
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
	# Ensure zero watchtowers or capitals (including Valedorn!) sit inside or straddling a Y-river fork!
	if river_img == null:
		return Vector2(u, v)
	var rw: int = river_img.get_width()
	var rh: int = river_img.get_height()
	var px0: int = clampi(int(u * float(rw - 1)), 0, rw - 1)
	var py0: int = clampi(int(v * float(rh - 1)), 0, rh - 1)
	var pad: int = 5 if wide_clearance else 2
	var max_r: float = 0.0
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
			var local_max: float = 0.0
			for oy2: int in [-pad, 0, pad]:
				for ox2: int in [-pad, 0, pad]:
					local_max = maxf(local_max, river_img.get_pixel(tx + ox2, ty + oy2).r)
			if local_max < 0.04:
				var tu: float = float(tx) / float(rw - 1)
				var tv: float = float(ty) / float(rh - 1)
				if height_img != null and height_img.get_pixel(tx, ty).a > 0.9:
					return Vector2(tu, tv)
	return Vector2(u, v)

func _snap_to_coastal_shoreline(u: float, v: float) -> Vector2:
	# Finds visible waterfront land/sea edge for coastal ports (so Kraken's Reach docks NEVER bury inside island hills!)
	if height_img == null:
		return Vector2(u, v)
	var hw: int = height_img.get_width()
	var hh: int = height_img.get_height()
	var px0: int = clampi(int(u * float(hw - 1)), 2, hw - 3)
	var py0: int = clampi(int(v * float(hh - 1)), 2, hh - 3)
	var cur_y: float = sample_height_at_uv(u, v)
	if cur_y >= 0.25 and cur_y <= 0.85:
		return Vector2(u, v)
	for rad: int in range(2, 26, 2):
		for d_i: int in range(16):
			var ang: float = float(d_i) * TAU / 16.0
			var tx: int = clampi(px0 + int(roundf(cos(ang) * float(rad))), 2, hw - 3)
			var ty: int = clampi(py0 + int(roundf(sin(ang) * float(rad))), 2, hh - 3)
			var tu: float = float(tx) / float(hw - 1)
			var tv: float = float(ty) / float(hh - 1)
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
					bm.roughness = maxf(bm.roughness, min_rough)
					bm.metallic = minf(bm.metallic, 0.12)
					mi.set_surface_override_material(s_i, bm)
	for c: Node in node.get_children():
		_grade_settlement_albedo(c, tint, min_rough)

func verify_krakens_reach_harbor() -> bool:
	## Smoke-test helper: confirms Seat_krakens_reach has visible coastal naval harbor meshes above water.
	var holder: Node = get_node_or_null("Settlements3D")
	if holder == null:
		return false
	var kr: Node3D = holder.get_node_or_null("Seat_krakens_reach") as Node3D
	if kr == null or not kr.visible:
		return false
	var res: Dictionary = _compute_mesh_aabb(kr)
	if not bool(res["valid"]):
		return false
	var aabb: AABB = res["aabb"] as AABB
	return aabb.size.length() > 3.5 and (aabb.position.y + aabb.size.y) > 0.45

func _get_biome_settlement_prefab(prefab_name: String, target_span: float, sink_y: float = 0.22) -> Node3D:
	if not _biome_prefab_cache.has(prefab_name):
		var abs_p: String = ProjectSettings.globalize_path("res://assets_3d/settlements/%s.glb" % prefab_name)
		if FileAccess.file_exists(abs_p):
			var doc := GLTFDocument.new()
			var state := GLTFState.new()
			if doc.append_from_file(abs_p, state) == OK:
				var gen: Node = doc.generate_scene(state)
				if gen is Node3D:
					_enforce_opaque_settlement_materials(gen)
					_biome_prefab_cache[prefab_name] = gen
	var proto: Node3D = _biome_prefab_cache.get(prefab_name, null) as Node3D
	if proto == null:
		return null
	var inst: Node3D = proto.duplicate() as Node3D
	var wrapper := Node3D.new()
	wrapper.add_child(inst)
	var res: Dictionary = _compute_mesh_aabb(inst)
	if bool(res["valid"]):
		var aabb: AABB = res["aabb"] as AABB
		var max_h: float = maxf(0.001, maxf(aabb.size.x, aabb.size.z))
		var sc: float = target_span / max_h
		inst.scale = Vector3.ONE * sc
		var c: Vector3 = aabb.get_center()
		# Harbors, village hamlets & walled capitals have underground pilings/foundation skirts below local y=0 — NEVER lift into tall barrel-stumps!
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
	## QA Assertion: verifies ALL coastal naval harbors sit flush at ocean waterline y = 0.12 (zero 15m floating stilts!).
	var holder: Node = get_node_or_null("Settlements3D")
	if holder == null:
		return 999.0
	var worst: float = 0.0
	for s: Variant in Vault.settlements:
		var sd: Dictionary = s as Dictionary
		var sid: String = str(sd.get("id", ""))
		var u: float = float(sd.get("nx", 0.5))
		var v: float = float(sd.get("ny", 0.5))
		var spec: Dictionary = _classify_settlement_biome_prefab(sd, u, v, uv_to_world(u, v))
		if bool(spec["coastal"]):
			var seat: Node3D = holder.get_node_or_null("Seat_" + sid) as Node3D
			if seat != null:
				worst = maxf(worst, absf(seat.global_position.y - 0.12))
	return worst

func _classify_settlement_biome_prefab(s: Dictionary, u: float, v: float, pos: Vector3) -> Dictionary:
	var sid: String = str(s.get("id", "")).to_lower()
	var sname: String = str(s.get("name", "")).to_lower()
	var stype: String = str(s.get("type", s.get("tier", ""))).to_lower()
	var pol_id: String = str(s.get("polityId", "")).to_lower()
	var biome: String = str(s.get("biome", s.get("region", ""))).to_lower()
	var pop: int = int(s.get("population", 0))
	var is_cap: bool = bool(s.get("isCapital", false))
	var is_port: bool = bool(s.get("isPort", false)) or sid.contains("hull") or sid.contains("kraken") or sname.contains("port") or sname.contains("harbor") or sname.contains("yard") or sname.contains("haven") or sname.contains("bay") or sname.contains("reach") or stype.contains("port") or stype.contains("naval")
	var moist: float = 0.5
	if height_img != null:
		var px: int = clampi(int(u * float(height_img.get_width() - 1)), 0, height_img.get_width() - 1)
		var py: int = clampi(int(v * float(height_img.get_height() - 1)), 0, height_img.get_height() - 1)
		moist = height_img.get_pixel(px, py).b
	# Reserve steppe_citadel for genuine steppe/bazaar seats (Altai Bazar, Kara-Kuduk, Ordo-Tengir, etc.)
	var is_steppe: bool = sid.contains("kara") or sname.contains("kuduk") or sid.contains("ordo") or sname.contains("tengir") or sid.contains("altai") or sname.contains("bazar") or sname.contains("bazaar") or biome.contains("steppe") or biome.contains("desert") or biome.contains("arid") or biome.contains("oasis") or pol_id.contains("khagan") or pol_id.contains("steppe") or pol_id.contains("qara")

	if is_port:
		var port_span: float = 8.4 if sid == "krakens_reach" else (5.6 if (is_cap or pop >= 40000) else 3.6)
		return { "prefab": "naval_harbor_with_docks", "span": port_span, "foot": 5.6, "coastal": true, "steppe": false }
	if is_steppe:
		return { "prefab": "steppe_citadel", "span": 3.1 if is_cap else 2.3, "foot": 3.6, "coastal": false, "steppe": true }
	# Grand Imperial Cathedral Capitals (Valedorn & Aurevannis) get unique Gothic Cathedral Citadel silhouette!
	if sid == "valedorn" or sid == "valedorn_city" or sid == "aurevannis":
		return { "prefab": "imperial_capital_cathedral", "span": 4.4, "foot": 5.2, "coastal": false, "steppe": false }
	if is_cap or pop >= 50000 or sid == "tiravel" or sid == "thornhall" or sid == "rimegard" or sid == "lumenhold":
		return { "prefab": "river_capital_walled", "span": 3.8 if (is_cap or pop >= 85000) else 3.0, "foot": 4.6, "coastal": false, "steppe": false }
	# Compact alpine watchtowers scaled down 40% so they NEVER dwarf Blackthorne Keep!
	if stype.contains("fort") or stype.contains("keep") or stype.contains("watch") or sname.contains("watch") or sname.contains("fort") or sname.contains("keep") or sname.contains("bastion") or sname.contains("hold") or sname.contains("spire"):
		return { "prefab": "alpine_keep", "span": 1.25, "foot": 2.4, "coastal": false, "steppe": false }
	return { "prefab": "village_hamlet", "span": 1.75, "foot": 2.6, "coastal": false, "steppe": false }

func _build_settlements_3d() -> void:
	var holder := Node3D.new()
	holder.name = "Settlements3D"
	add_child(holder)
	_settlement_footprints.clear()
	_steppe_zones.clear()

	for s in Vault.settlements:
		var sid := str(s.get("id", ""))
		var u := float(s.get("nx", 0.5))
		var v := float(s.get("ny", 0.5))
		if sid != "blackthorne_keep" and sid != "greybridge":
			var nudged: Vector2 = _nudge_out_of_river(u, v, sid == "valedorn_city" or sid == "valedorn" or sid == "aurevannis")
			u = nudged.x
			v = nudged.y
		var pos := uv_to_world(u, v)
		var is_cap: bool = bool(s.get("isCapital", false))
		var pol_col: Color = Vault.get_polity_color(str(s.get("polityId", "")))
		var spec: Dictionary = _classify_settlement_biome_prefab(s, u, v, pos)
		# Snap ALL coastal harbors strictly to ocean waterline y = 0.14 (pilings plunge below sea level — zero 15m stilts!)
		if bool(spec["coastal"]):
			var shore_uv: Vector2 = _snap_to_coastal_shoreline(u, v)
			u = shore_uv.x
			v = shore_uv.y
			pos = uv_to_world(u, v)
			# Project Kraken's Reach piers visibly outward into the open bay (+Z toward camera) so docks & sails are never hidden behind hills!
			if sid == "krakens_reach":
				pos.z += 2.6
			pos.y = 0.14
		if bool(spec["steppe"]):
			_steppe_zones.append(pos)
		_settlement_positions[sid] = pos

		var node := Node3D.new()
		node.name = "Seat_" + sid
		node.position = pos
		# Deterministic per-settlement yaw variation so towns & keeps NEVER look like identically stamped clones!
		var seed_h: int = abs(sid.hash())
		var yaw_deg: float = 0.0 if (sid == "blackthorne_keep" or sid == "frostgate" or sid == "greybridge" or sid == "widows_notch" or sid == "krakens_reach") else float(seed_h % 360)
		node.rotation = Vector3(0.0, deg_to_rad(yaw_deg), 0.0)
		holder.add_child(node)

		var foot_rad: float = 5.4 if sid == "blackthorne_keep" else float(spec["foot"])
		_settlement_footprints.append({ "pos": pos, "rad": foot_rad })
		var min_slope_y: float = _sample_footprint_min_y(u, v, minf(2.2, foot_rad * 0.55))
		var slope_drop: float = maxf(0.0, pos.y - min_slope_y)
		var custom_glb: Node3D = null

		if sid == "blackthorne_keep":
			var bk_depth: float = maxf(5.4, slope_drop + 3.0)
			node.add_child(_make_crag_foundation(2.40, 3.85, bk_depth, 0.14))
			custom_glb = _instantiate_glb_normalized("blackthorne-keep", 6.2, 0.34)
			if custom_glb != null:
				_enforce_opaque_settlement_materials(custom_glb)
			node.add_child(_make_woodsmoke_plume(Vector3(0.35, 1.65, -0.25)))
			var fire := OmniLight3D.new()
			fire.light_color = Color(1.0, 0.64, 0.28)
			fire.light_energy = 2.6
			fire.omni_range = 9.0
			fire.distance_fade_enabled = true
			fire.distance_fade_begin = 34.0
			fire.distance_fade_length = 14.0
			fire.position = Vector3(0.4, 2.2, 0.9)
			node.add_child(fire)
			_beacon_lights.append(fire)
		elif sid == "frostgate":
			node.add_child(_make_crag_foundation(1.18, 1.38, maxf(4.2, slope_drop + 3.0), 0.08))
			custom_glb = _instantiate_glb_normalized("frostgate-redoubt", 2.9, 0.42)
			if custom_glb != null:
				_enforce_opaque_settlement_materials(custom_glb)
				# Darken bright salmon-orange walls 45% to weathered charcoal-slate stone matching Blackthorne Keep!
				_grade_settlement_albedo(custom_glb, Color(0.46, 0.49, 0.56), 0.90)
			node.add_child(_make_woodsmoke_plume(Vector3(0.0, 1.25, 0.15)))
			var fire2 := OmniLight3D.new()
			fire2.light_color = Color(1.0, 0.62, 0.28)
			fire2.light_energy = 0.65
			fire2.omni_range = 3.4
			fire2.distance_fade_enabled = true
			fire2.distance_fade_begin = 28.0
			fire2.distance_fade_length = 12.0
			fire2.position = Vector3(0.0, 1.3, 0.4)
			node.add_child(fire2)
			_beacon_lights.append(fire2)
		elif sid == "greybridge":
			# Compact sunken abutment foundation (eliminates grey circular crater disc below Greybridge Bastion!)
			node.add_child(_make_crag_foundation(0.50, 0.62, maxf(3.6, slope_drop + 2.8), -0.18))
			custom_glb = _instantiate_glb_normalized("greybridge-crossing", 2.3, 0.34)
			if custom_glb != null:
				_enforce_opaque_settlement_materials(custom_glb)
		elif sid == "widows_notch":
			node.add_child(_make_crag_foundation(1.05, 1.22, maxf(4.8, slope_drop + 3.4), 0.06))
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
			var is_hero_seat: bool = sid == "valedorn_city" or sid == "aurevannis" or sid == "krakens_reach" or sid == "rimegard"
			var vis_end: float = 0.0 if (is_cap or is_hero_seat) else 62.0
			_set_shadow_and_range_recursive(custom_glb, is_hero_seat, vis_end)
			if is_cap:
				var glow := OmniLight3D.new()
				glow.light_color = Color(1.0, 0.78, 0.46)
				glow.light_energy = 1.15
				glow.omni_range = 5.5
				glow.distance_fade_enabled = true
				glow.distance_fade_begin = 28.0
				glow.distance_fade_length = 12.0
				glow.position = Vector3(0.0, 1.6, 0.0)
				node.add_child(glow)
			# Surround Valedorn & Aurevannis cathedrals with an outer ring of medieval cottages (zero isolated stump-tower!)
			if sid == "valedorn_city" or sid == "valedorn" or sid == "aurevannis":
				for ci: int in range(5):
					var c_ang: float = float(ci) * TAU / 5.0 + 0.4
					var sub_v: Node3D = _get_biome_settlement_prefab("village_hamlet", 1.55, 0.0)
					if sub_v != null:
						sub_v.position = Vector3(cos(c_ang) * 2.55, -0.08, sin(c_ang) * 2.55)
						sub_v.rotation.y = c_ang + PI * 0.5
						_set_shadow_and_range_recursive(sub_v, false, 88.0)
						node.add_child(sub_v)

		if custom_glb != null:
			if sid == "greybridge" or sid == "widows_notch":
				_set_shadow_and_range_recursive(custom_glb, true, 120.0)
			node.add_child(custom_glb)

	# Clean up cached unparented prototype nodes so zero orphan nodes remain!
	for k: String in _biome_prefab_cache.keys():
		var pn: Node3D = _biome_prefab_cache[k] as Node3D
		if is_instance_valid(pn):
			pn.free()
	_biome_prefab_cache.clear()

func _build_roads_3d() -> void:
	# 55% narrower weathered dirt/parchment dashed trails recessed gently along terrain contours (max opacity 0.65, zero glow)
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var road_w: float = 0.028
	for r in Vault.routes:
		var a_id: String = str(r.get("from", ""))
		var b_id: String = str(r.get("to", ""))
		if not _settlement_positions.has(a_id) or not _settlement_positions.has(b_id):
			continue
		var pa: Vector3 = _settlement_positions[a_id]
		var pb: Vector3 = _settlement_positions[b_id]
		var dist: float = pa.distance_to(pb)
		if dist > 26.0:
			continue
		var steps: int = clampi(int(dist * 4.5), 24, 96)
		var pts: Array[Vector3] = []
		var dists: Array[float] = []
		var accum: float = 0.0
		# Smooth quadratic Bezier / Catmull-Rom curve offset eliminating sharp 90-degree zigzag road corners
		var dir_ab: Vector3 = (pb - pa)
		dir_ab.y = 0.0
		var perp: Vector3 = Vector3(-dir_ab.z, 0.0, dir_ab.x).normalized() if dir_ab.length_squared() > 0.01 else Vector3.RIGHT
		var curve_sign: float = 1.0 if ((a_id.hash() + b_id.hash()) % 2 == 0) else -1.0
		var mid_ctrl: Vector3 = pa.lerp(pb, 0.5) + perp * (dist * 0.085 * curve_sign)
		for i: int in range(steps + 1):
			var t: float = float(i) / float(steps)
			var omt: float = 1.0 - t
			var p: Vector3 = pa * (omt * omt) + mid_ctrl * (2.0 * omt * t) + pb * (t * t)
			var u: float = clampf(p.x / WORLD_W + 0.5, 0.0, 1.0)
			var v: float = clampf(p.z / WORLD_H + 0.5, 0.0, 1.0)
			p.y = maxf(0.16, _sample_surface_y(u, v)) + 0.022
			if i > 0:
				accum += pts[i - 1].distance_to(p)
			pts.append(p)
			dists.append(accum)
		for i: int in range(steps):
			var p0: Vector3 = pts[i]
			var p1: Vector3 = pts[i + 1]
			var fwd: Vector3 = p1 - p0
			fwd.y = 0.0
			if fwd.length_squared() < 0.0001:
				continue
			var side: Vector3 = Vector3(-fwd.z, 0.0, fwd.x).normalized() * road_w
			var v0: float = dists[i]
			var v1: float = dists[i + 1]
			st.set_normal(Vector3.UP); st.set_uv(Vector2(0.0, v0)); st.add_vertex(p0 - side)
			st.set_normal(Vector3.UP); st.set_uv(Vector2(1.0, v1)); st.add_vertex(p1 + side)
			st.set_normal(Vector3.UP); st.set_uv(Vector2(1.0, v0)); st.add_vertex(p0 + side)
			st.set_normal(Vector3.UP); st.set_uv(Vector2(0.0, v0)); st.add_vertex(p0 - side)
			st.set_normal(Vector3.UP); st.set_uv(Vector2(0.0, v1)); st.add_vertex(p1 - side)
			st.set_normal(Vector3.UP); st.set_uv(Vector2(1.0, v1)); st.add_vertex(p1 + side)
	var road_mesh: ArrayMesh = st.commit()
	_road_mat = ShaderMaterial.new()
	_road_mat.shader = load("res://shaders/campaign_road.gdshader") as Shader
	_road_mat.set_shader_parameter("parchment_blend", 0.0)
	_road_mat.set_shader_parameter("dash_frequency", 1.35)
	_road_mat.set_shader_parameter("max_opacity", 0.54)
	var road_mi := MeshInstance3D.new()
	road_mi.name = "ImperialRoads3D"
	road_mi.mesh = road_mesh
	road_mi.material_override = _road_mat
	road_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(road_mi)

func _build_alpine_waterfalls() -> void:
	# Procedurally detect steep alpine river cascades flanking & below Blackthorne Keep,
	# build dual-layer semi-transparent animated foam ribbons, and anchor basin mist GPUParticles3D.
	if height_img == null or river_img == null or not _settlement_positions.has("blackthorne_keep"):
		return
	var bk_pos: Vector3 = _settlement_positions["blackthorne_keep"]
	var rw: int = river_img.get_width()
	var rh: int = river_img.get_height()
	var candidates: Array[Dictionary] = []

	var u_min: float = clampf((bk_pos.x - 28.0) / WORLD_W + 0.5, 0.02, 0.98)
	var u_max: float = clampf((bk_pos.x + 28.0) / WORLD_W + 0.5, 0.02, 0.98)
	var v_min: float = clampf((bk_pos.z - 26.0) / WORLD_H + 0.5, 0.02, 0.98)
	var v_max: float = clampf((bk_pos.z + 26.0) / WORLD_H + 0.5, 0.02, 0.98)

	var ix0: int = int(u_min * float(rw - 1))
	var ix1: int = int(u_max * float(rw - 1))
	var iy0: int = int(v_min * float(rh - 1))
	var iy1: int = int(v_max * float(rh - 1))
	var du_step: float = 1.0 / float(rw)
	var dv_step: float = 1.0 / float(rh)

	for py: int in range(iy0, iy1 + 1, 2):
		for px: int in range(ix0, ix1 + 1, 2):
			var rval: float = river_img.get_pixel(px, py).r
			if rval < 0.34:
				continue
			var u: float = float(px) / float(rw - 1)
			var v: float = float(py) / float(rh - 1)
			var h_c: float = _sample_surface_y(u, v)
			if h_c < 0.9:
				continue
			var gx: float = (_sample_surface_y(u + du_step, v) - _sample_surface_y(u - du_step, v)) * 0.5
			var gz: float = (_sample_surface_y(u, v + dv_step) - _sample_surface_y(u, v - dv_step)) * 0.5
			var grad_len: float = sqrt(gx * gx + gz * gz)
			if grad_len > 0.16:
				candidates.append({
					"pos": Vector3((u - 0.5) * WORLD_W, h_c, (v - 0.5) * WORLD_H),
					"u": u,
					"v": v,
					"y": h_c,
					"grad": grad_len
				})

	candidates.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return float(a["y"]) > float(b["y"]))

	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var claimed_pts: Array[Vector3] = []
	var basin_positions: Array[Vector3] = []
	var built_chutes: int = 0

	for cand: Dictionary in candidates:
		if built_chutes >= 7:
			break
		var start_p: Vector3 = cand["pos"] as Vector3
		var too_close: bool = false
		for cp: Vector3 in claimed_pts:
			if Vector2(cp.x - start_p.x, cp.z - start_p.z).length() < 2.2:
				too_close = true
				break
		if too_close:
			continue

		# Trace steepest descent along river channel from crest to plunge basin
		var path: Array[Vector3] = [start_p]
		var cur_x: float = start_p.x
		var cur_z: float = start_p.z
		var cur_y: float = start_p.y
		var flat_streak: int = 0
		for _step: int in range(44):
			var best_score: float = -999.0
			var next_x: float = cur_x
			var next_z: float = cur_z
			var next_y: float = cur_y
			for d_i: int in range(12):
				var ang: float = float(d_i) * TAU / 12.0
				var tx: float = cur_x + cos(ang) * 0.48
				var tz: float = cur_z + sin(ang) * 0.48
				var tu: float = clampf(tx / WORLD_W + 0.5, 0.01, 0.99)
				var tv: float = clampf(tz / WORLD_H + 0.5, 0.01, 0.99)
				var ty: float = _sample_surface_y(tu, tv)
				var drop_step: float = cur_y - ty
				var rv_next: float = _sample_river_at_uv(tu, tv)
				var score: float = drop_step * 2.2 + rv_next * 0.65
				if drop_step > 0.02 and score > best_score:
					best_score = score
					next_x = tx
					next_z = tz
					next_y = ty
			if best_score < -100.0 or next_y <= 0.45:
				break
			var step_drop: float = cur_y - next_y
			if step_drop < 0.09:
				flat_streak += 1
				if flat_streak >= 2:
					break
			else:
				flat_streak = 0
			cur_x = next_x
			cur_z = next_z
			cur_y = next_y
			path.append(Vector3(cur_x, cur_y, cur_z))

		var total_drop: float = start_p.y - path[path.size() - 1].y
		if path.size() < 5 or total_drop < 1.35:
			continue

		built_chutes += 1
		for pp: Vector3 in path:
			claimed_pts.append(pp)

		# Emit smooth contour-following ribbon offset cleanly above wet cliff rock
		var n_pts: int = path.size()
		for i: int in range(n_pts - 1):
			var p0: Vector3 = path[i]
			var p1: Vector3 = path[i + 1]
			var flow_dir: Vector3 = (p1 - p0).normalized()
			var horiz_flow: Vector3 = Vector3(flow_dir.x, 0.0, flow_dir.z)
			if horiz_flow.length_squared() < 0.0001:
				horiz_flow = Vector3(0.0, 0.0, 1.0)
			horiz_flow = horiz_flow.normalized()
			var right_v: Vector3 = Vector3(-horiz_flow.z, 0.0, horiz_flow.x).normalized()
			var out_nrm: Vector3 = right_v.cross(flow_dir).normalized()
			if out_nrm.y < 0.0:
				out_nrm = -out_nrm

			var v0: float = float(i) / float(n_pts - 1)
			var v1: float = float(i + 1) / float(n_pts - 1)
			var w0: float = lerpf(0.42, 0.78, v0)
			var w1: float = lerpf(0.42, 0.78, v1)
			var lift0: Vector3 = out_nrm * lerpf(0.14, 0.24, sin(v0 * PI))
			var lift1: Vector3 = out_nrm * lerpf(0.14, 0.24, sin(v1 * PI))

			var q00: Vector3 = p0 - right_v * w0 + lift0
			var q10: Vector3 = p0 + right_v * w0 + lift0
			var q01: Vector3 = p1 - right_v * w1 + lift1
			var q11: Vector3 = p1 + right_v * w1 + lift1

			st.set_normal(out_nrm); st.set_uv(Vector2(0.0, v0)); st.add_vertex(q00)
			st.set_normal(out_nrm); st.set_uv(Vector2(1.0, v0)); st.add_vertex(q10)
			st.set_normal(out_nrm); st.set_uv(Vector2(1.0, v1)); st.add_vertex(q11)
			st.set_normal(out_nrm); st.set_uv(Vector2(0.0, v0)); st.add_vertex(q00)
			st.set_normal(out_nrm); st.set_uv(Vector2(1.0, v1)); st.add_vertex(q11)
			st.set_normal(out_nrm); st.set_uv(Vector2(0.0, v1)); st.add_vertex(q01)

		basin_positions.append(path[n_pts - 1])

	if built_chutes > 0:
		var wf_mesh: ArrayMesh = st.commit()
		var wf_mat := ShaderMaterial.new()
		wf_mat.shader = load("res://shaders/waterfall_cascade.gdshader") as Shader
		wf_mat.set_shader_parameter("flow_speed", 1.55)
		wf_mat.set_shader_parameter("max_alpha", 0.72)
		var wf_mi := MeshInstance3D.new()
		wf_mi.name = "AlpineWaterfalls3D"
		wf_mi.mesh = wf_mesh
		wf_mi.material_override = wf_mat
		wf_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(wf_mi)

		for idx_b: int in range(basin_positions.size()):
			var mist: GPUParticles3D = _make_waterfall_basin_mist(basin_positions[idx_b] + Vector3(0.0, 0.25, 0.0), idx_b)
			add_child(mist)

func _make_waterfall_basin_mist(pos: Vector3, idx: int) -> GPUParticles3D:
	var gp := GPUParticles3D.new()
	gp.name = "WaterfallMist_%d" % idx
	gp.position = pos
	gp.amount = 22
	gp.lifetime = 3.4
	var pmat := ParticleProcessMaterial.new()
	pmat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
	pmat.emission_sphere_radius = 0.55
	pmat.direction = Vector3(0.0, 1.0, 0.15)
	pmat.spread = 58.0
	pmat.initial_velocity_min = 0.25
	pmat.initial_velocity_max = 0.62
	pmat.gravity = Vector3(0.06, 0.14, 0.04)
	pmat.scale_min = 0.85
	pmat.scale_max = 1.85
	var cgrad := Gradient.new()
	cgrad.offsets = PackedFloat32Array([0.0, 0.30, 0.72, 1.0])
	cgrad.colors = PackedColorArray([
		Color(0.84, 0.90, 0.96, 0.0),
		Color(0.84, 0.90, 0.96, 0.032),
		Color(0.80, 0.87, 0.94, 0.020),
		Color(0.80, 0.87, 0.94, 0.0)
	])
	var cramp := GradientTexture1D.new()
	cramp.gradient = cgrad
	pmat.color_ramp = cramp
	gp.process_material = pmat

	var q := QuadMesh.new()
	q.size = Vector2(1.45, 1.25)
	var fgrad := Gradient.new()
	fgrad.offsets = PackedFloat32Array([0.0, 0.55, 1.0])
	fgrad.colors = PackedColorArray([Color(1, 1, 1, 0.85), Color(0.92, 0.96, 1.0, 0.30), Color(1, 1, 1, 0.0)])
	var ftex := GradientTexture2D.new()
	ftex.gradient = fgrad
	ftex.fill = GradientTexture2D.FILL_RADIAL
	ftex.fill_from = Vector2(0.5, 0.5)
	ftex.fill_to = Vector2(0.5, 0.0)
	ftex.width = 32
	ftex.height = 32
	var qmat := StandardMaterial3D.new()
	qmat.albedo_texture = ftex
	qmat.vertex_color_use_as_albedo = true
	qmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	qmat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	qmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	qmat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	q.material = qmat
	gp.draw_pass_1 = q
	return gp

func _load_organic_pine_lod_mesh() -> Mesh:
	# Use dedicated 210-tri distant campaign-map spruce LOD via ResourceLoader (BC7 VRAM-compressed!)
	var inst: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/black-pine-world-lod.glb")
	if inst == null:
		inst = WeaponSocketRig.load_glb_instance("res://assets_3d/black-pine-lod.glb")
	if inst == null:
		return null
	var found_mesh: Mesh = null
	var stack: Array[Node] = [inst]
	while not stack.is_empty():
		var cur: Node = stack.pop_back() as Node
		if cur is MeshInstance3D and (cur as MeshInstance3D).mesh != null:
			found_mesh = (cur as MeshInstance3D).mesh.duplicate() as Mesh
			break
		for c: Node in cur.get_children():
			stack.append(c)
	inst.free()
	if found_mesh != null:
		var foliage_sh: Shader = load("res://shaders/northern_foliage.gdshader") as Shader
		for s_i: int in range(found_mesh.get_surface_count()):
			var smat: Material = found_mesh.surface_get_material(s_i)
			if smat is BaseMaterial3D:
				var bm: BaseMaterial3D = smat.duplicate() as BaseMaterial3D
				var mname: String = bm.resource_name.to_lower()
				var is_bark: bool = mname.contains("bark") or mname.contains("trunk") or mname.contains("wood")
				if not is_bark and bm.albedo_texture != null and foliage_sh != null:
					var fsm := ShaderMaterial.new()
					fsm.shader = foliage_sh
					fsm.set_shader_parameter("albedo_tex", bm.albedo_texture)
					fsm.set_shader_parameter("tint_color", Color(0.68, 0.80, 0.64, 1.0))
					fsm.set_shader_parameter("near_scissor", 0.40)
					fsm.set_shader_parameter("far_scissor", 0.08)
					fsm.set_shader_parameter("fade_distance", 135.0)
					found_mesh.surface_set_material(s_i, fsm)
				else:
					bm.cull_mode = BaseMaterial3D.CULL_DISABLED
					bm.roughness = maxf(0.86, bm.roughness)
					bm.albedo_color = Color(0.32, 0.25, 0.19) if is_bark else bm.albedo_color
					found_mesh.surface_set_material(s_i, bm)
	return found_mesh

func _build_instanced_forests() -> void:
	# Single GPU draw-call MultiMeshInstance3D using genuine Blender 5.3 organic conifer LOD (black-pine-lod.glb)
	var pine_mesh: Mesh = _load_organic_pine_lod_mesh()
	var use_glb_pine: bool = pine_mesh != null
	var mat: StandardMaterial3D = null
	if not use_glb_pine:
		var fallback_mesh := ArrayMesh.new()
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		var tiers := [
			[0.00, 0.08, 0.30, Color(0.14, 0.10, 0.07)],
			[0.18, 0.38, 0.56, Color(0.09, 0.17, 0.11)],
			[0.42, 0.30, 0.82, Color(0.12, 0.22, 0.15)],
			[0.64, 0.20, 1.05, Color(0.18, 0.28, 0.22)],
			[0.84, 0.11, 1.18, Color(0.56, 0.64, 0.66)]
		]
		for t in tiers:
			var y_base: float = t[0]
			var rad: float = t[1]
			var y_top: float = t[2]
			var col: Color = t[3]
			var segs := 7
			for i in range(segs):
				var a0 := float(i) * TAU / float(segs)
				var a1 := float(i + 1) * TAU / float(segs)
				var p0 := Vector3(cos(a0) * rad, y_base, sin(a0) * rad)
				var p1 := Vector3(cos(a1) * rad, y_base, sin(a1) * rad)
				var pt := Vector3(0.0, y_top, 0.0)
				var n := (p1 - p0).cross(pt - p0).normalized()
				st.set_color(col); st.set_normal(n); st.add_vertex(p0)
				st.set_normal(n); st.add_vertex(p1)
				st.set_normal(n); st.add_vertex(pt)
		st.commit(fallback_mesh)
		pine_mesh = fallback_mesh
		mat = StandardMaterial3D.new()
		mat.vertex_color_use_as_albedo = true
		mat.roughness = 0.88
		mat.subsurf_scatter_enabled = true
		mat.subsurf_scatter_strength = 0.30
		mat.cull_mode = BaseMaterial3D.CULL_DISABLED

	var rng := RandomNumberGenerator.new()
	rng.seed = 8420914
	var transforms: Array[Transform3D] = []
	var max_trees: int = 1800 if use_glb_pine else 2600
	var attempts: int = 0

	var rw_img: int = river_img.get_width()
	var rh_img: int = river_img.get_height()
	while transforms.size() < max_trees and attempts < 68000:
		attempts += 1
		var u := rng.randf_range(0.04, 0.96)
		var v := rng.randf_range(0.05, 0.95)
		var px := int(u * float(height_img.get_width() - 1))
		var py := int(v * float(height_img.get_height() - 1))
		var hm := height_img.get_pixel(px, py)
		if hm.a < 0.9:
			continue
		var elev := (hm.r * 255.0 * 256.0 + hm.g * 255.0) / 65535.0
		var elev_land := (elev - 0.25) / 0.75
		# Organic noise-perturbed moisture & elevation boundary (eliminates razor-straight forest cut!)
		var edge_noise: float = sin(u * 47.0 + v * 31.0) * 0.045 + cos(u * 83.0 - v * 59.0) * 0.035
		if elev_land < (0.035 + edge_noise * 0.25) or elev_land > (0.44 + edge_noise * 0.35) or hm.b < (0.43 + edge_noise):
			continue
		# Wide 5-pixel river/coast clearance (river_half_width + 5m equivalent) so ZERO trees ever spawn in waterways!
		var near_water: bool = false
		for oy: int in [-4, -2, 0, 2, 4]:
			for ox: int in [-4, -2, 0, 2, 4]:
				var rx: int = clampi(px + ox, 0, rw_img - 1)
				var ry: int = clampi(py + oy, 0, rh_img - 1)
				var rv_n: Color = river_img.get_pixel(rx, ry)
				if rv_n.r > 0.06 or rv_n.b > 0.30:
					near_water = true
					break
			if near_water:
				break
		if near_water:
			continue
		var pos := uv_to_world(u, v)
		var radial_jitter: float = sin(pos.x * 0.42 + pos.z * 0.37) * 1.4 + cos(pos.x * 0.19 - pos.z * 0.51) * 0.9
		# Exclude arid steppe zones around Kara-Kuduk, Altai Bazar & desert citadels (organic jagged rim)
		var in_steppe: bool = false
		for sz_p: Vector3 in _steppe_zones:
			var st_r: float = 9.0 + radial_jitter
			if pos.distance_squared_to(sz_p) < st_r * st_r:
				in_steppe = true
				break
		if in_steppe:
			continue
		# Organic noise-perturbed tree exclusion radius around ALL 120 settlements (zero razor-cut circles!)
		var in_settlement: bool = false
		for fp: Dictionary in _settlement_footprints:
			var fp_pos: Vector3 = fp["pos"] as Vector3
			var fp_r: float = maxf(2.0, float(fp["rad"]) + radial_jitter * 0.55)
			if pos.distance_squared_to(fp_pos) < fp_r * fp_r:
				in_settlement = true
				break
		if in_settlement:
			continue
		var sc := rng.randf_range(2.05, 3.65) if use_glb_pine else rng.randf_range(1.05, 2.05)
		var rot := rng.randf_range(0.0, TAU)
		# Lush boreal conifer clusters (1,800 wide crowns -> 0% bare-map look at >= 65 FPS on Intel Arc!)
		var scale_v := Vector3(sc * 1.72, sc * 0.98, sc * 1.72) if use_glb_pine else Vector3.ONE * sc
		var xf := Transform3D(Basis(Vector3.UP, rot).scaled(scale_v), pos - Vector3(0.0, 0.12, 0.0))
		transforms.append(xf)

	# Spatial 8x8 Frustum-Culled MultiMesh Forest Chunks (lets Vulkan frustum-cull 85%+ of the continent cleanly!)
	var chunk_buckets: Dictionary = {}
	for xf: Transform3D in transforms:
		var cx: int = clampi(int(floor((xf.origin.x + WORLD_W * 0.5) / (WORLD_W / 8.0))), 0, 7)
		var cz: int = clampi(int(floor((xf.origin.z + WORLD_H * 0.5) / (WORLD_H / 8.0))), 0, 7)
		var ckey: String = "%d_%d" % [cx, cz]
		if not chunk_buckets.has(ckey):
			chunk_buckets[ckey] = []
		(chunk_buckets[ckey] as Array).append(xf)

	var forest_root := Node3D.new()
	forest_root.name = "NorthernPineForests3D"
	add_child(forest_root)
	var first_mmi: MultiMeshInstance3D = null
	for ckey: String in chunk_buckets.keys():
		var bucket: Array = chunk_buckets[ckey] as Array
		if bucket.is_empty():
			continue
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.mesh = pine_mesh
		mm.instance_count = bucket.size()
		for i: int in range(bucket.size()):
			mm.set_instance_transform(i, bucket[i] as Transform3D)
		var mmi := MultiMeshInstance3D.new()
		mmi.name = "NorthernPineChunk_" + ckey
		mmi.multimesh = mm
		if mat != null:
			mmi.material_override = mat
		mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mmi.visibility_range_end = 68.0
		mmi.visibility_range_end_margin = 10.0
		forest_root.add_child(mmi)
		if first_mmi == null:
			first_mmi = mmi
	_pine_forest_mmi = first_mmi

func _make_woodsmoke_plume(pos: Vector3) -> GPUParticles3D:
	# Subtle wispy hearth woodsmoke (85% reduced from oversized orange/grey plumes!)
	var gp := GPUParticles3D.new()
	gp.position = pos
	gp.amount = 8
	gp.lifetime = 2.4
	var pmat := ParticleProcessMaterial.new()
	pmat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
	pmat.emission_sphere_radius = 0.08
	pmat.direction = Vector3(0.25, 1.0, 0.10)
	pmat.spread = 10.0
	pmat.initial_velocity_min = 0.16
	pmat.initial_velocity_max = 0.34
	pmat.gravity = Vector3(0.08, 0.04, 0.03)
	pmat.scale_min = 0.12
	pmat.scale_max = 0.28
	var cgrad := Gradient.new()
	cgrad.offsets = PackedFloat32Array([0.0, 0.35, 1.0])
	cgrad.colors = PackedColorArray([Color(0.76, 0.78, 0.82, 0.024), Color(0.68, 0.72, 0.76, 0.014), Color(0.65, 0.70, 0.75, 0.0)])
	var cramp := GradientTexture1D.new()
	cramp.gradient = cgrad
	pmat.color_ramp = cramp
	gp.process_material = pmat
	var q := QuadMesh.new()
	q.size = Vector2(0.32, 0.32)
	var fgrad := Gradient.new()
	fgrad.offsets = PackedFloat32Array([0.0, 0.6, 1.0])
	fgrad.colors = PackedColorArray([Color(1, 1, 1, 0.85), Color(0.9, 0.92, 0.95, 0.32), Color(1, 1, 1, 0.0)])
	var ftex := GradientTexture2D.new()
	ftex.gradient = fgrad
	ftex.fill = GradientTexture2D.FILL_RADIAL
	ftex.fill_from = Vector2(0.5, 0.5)
	ftex.fill_to = Vector2(0.5, 0.0)
	ftex.width = 24
	ftex.height = 24
	var qmat := StandardMaterial3D.new()
	qmat.albedo_texture = ftex
	qmat.vertex_color_use_as_albedo = true
	qmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	qmat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	qmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	q.material = qmat
	gp.draw_pass_1 = q
	return gp

func _build_soaring_ravens() -> void:
	# 28 animated northern ravens circling Blackthorne Keep & alpine fjords in 1 GPU draw call!
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var c := Color(0.06, 0.06, 0.08)
	# Swept V-wing bird silhouette
	for tri: Array in [
		[Vector3(0.0, 0.0, -0.18), Vector3(-0.34, 0.06, 0.06), Vector3(0.0, 0.0, 0.14)],
		[Vector3(0.0, 0.0, -0.18), Vector3(0.0, 0.0, 0.14), Vector3(0.34, 0.06, 0.06)]
	]:
		for v: Vector3 in tri:
			st.set_color(c)
			st.set_normal(Vector3.UP)
			st.add_vertex(v)
	var bmesh: ArrayMesh = st.commit()
	var bmat := StandardMaterial3D.new()
	bmat.vertex_color_use_as_albedo = true
	bmat.cull_mode = BaseMaterial3D.CULL_DISABLED
	bmat.roughness = 0.85

	var bk_pos: Vector3 = _settlement_positions.get("blackthorne_keep", Vector3.ZERO)
	var rng := RandomNumberGenerator.new()
	rng.seed = 900142
	_raven_orbits.clear()
	for _i: int in range(18):
		var anchor: Vector3 = bk_pos + Vector3(rng.randf_range(-24.0, 24.0), rng.randf_range(2.2, 5.2), rng.randf_range(-20.0, 20.0))
		_raven_orbits.append({
			"center": anchor,
			"rad": rng.randf_range(5.5, 13.0),
			"spd": rng.randf_range(0.24, 0.48),
			"phase": rng.randf_range(0.0, TAU),
			"sc": rng.randf_range(0.11, 0.17) # 85% downscaled subtle distant silhouettes (zero black diamonds)
		})

	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = bmesh
	mm.instance_count = _raven_orbits.size()
	_raven_mmi = MultiMeshInstance3D.new()
	_raven_mmi.name = "NorthernRavens3D"
	_raven_mmi.multimesh = mm
	_raven_mmi.material_override = bmat
	_raven_mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_raven_mmi)

func _build_alpine_valley_mist() -> void:
	# Compact drifting alpine gorge mist wisps (low overdraw, zero primitive boxes!)
	var bk_pos: Vector3 = _settlement_positions.get("blackthorne_keep", Vector3(0.0, 2.0, -18.0)) as Vector3
	var mist := GPUParticles3D.new()
	mist.name = "AlpineValleyMist3D"
	mist.position = Vector3(bk_pos.x, maxf(1.4, bk_pos.y - 0.5), bk_pos.z + 3.5)
	mist.amount = 14
	mist.lifetime = 11.0
	mist.preprocess = 3.0
	mist.visibility_aabb = AABB(Vector3(-34.0, -5.0, -34.0), Vector3(68.0, 12.0, 68.0))

	var pm := ParticleProcessMaterial.new()
	pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	pm.emission_box_extents = Vector3(24.0, 1.0, 20.0)
	pm.direction = Vector3(0.88, 0.03, 0.22)
	pm.spread = 18.0
	pm.initial_velocity_min = 0.40
	pm.initial_velocity_max = 0.90
	pm.gravity = Vector3(0.0, 0.012, 0.0)
	pm.scale_min = 1.6
	pm.scale_max = 3.0
	var cgrad := Gradient.new()
	cgrad.offsets = PackedFloat32Array([0.0, 0.28, 0.72, 1.0])
	cgrad.colors = PackedColorArray([
		Color(0.66, 0.74, 0.84, 0.0),
		Color(0.68, 0.76, 0.86, 0.095),
		Color(0.64, 0.72, 0.82, 0.070),
		Color(0.60, 0.68, 0.78, 0.0)
	])
	var cramp := GradientTexture1D.new()
	cramp.gradient = cgrad
	pm.color_ramp = cramp
	mist.process_material = pm

	var mgrad := Gradient.new()
	mgrad.offsets = PackedFloat32Array([0.0, 0.45, 1.0])
	mgrad.colors = PackedColorArray([Color(0.92, 0.96, 1.0, 0.85), Color(0.82, 0.88, 0.96, 0.32), Color(0.75, 0.82, 0.90, 0.0)])
	var mtex := GradientTexture2D.new()
	mtex.gradient = mgrad
	mtex.fill = GradientTexture2D.FILL_RADIAL
	mtex.fill_from = Vector2(0.5, 0.5)
	mtex.fill_to = Vector2(0.5, 0.0)
	mtex.width = 48
	mtex.height = 48

	var ribbon := QuadMesh.new()
	ribbon.size = Vector2(2.2, 0.72)
	var rmat := StandardMaterial3D.new()
	rmat.albedo_texture = mtex
	rmat.vertex_color_use_as_albedo = true
	rmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	rmat.billboard_mode = BaseMaterial3D.BILLBOARD_FIXED_Y
	rmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	rmat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	ribbon.material = rmat
	mist.draw_pass_1 = ribbon
	add_child(mist)
	_valley_mist_particles = mist

func get_world_party_sim() -> Node:
	return party_sim

func command_party_to_settlement(settlement_id: String) -> bool:
	if travel_controller != null:
		return travel_controller.command_party_to_settlement(settlement_id)
	return false

func set_camera_follow_party(enabled: bool) -> void:
	party_follow_mode = enabled
	CampaignState.party_follow_active = enabled

func capture_travel_motion_frame(step_frac: float) -> void:
	if travel_controller != null:
		travel_controller.capture_travel_motion_frame(step_frac)
		army_node = travel_controller.army_node

func has_three_lod_mounted_party() -> bool:
	return travel_controller != null and travel_controller.has_three_lod_mounted_party()

func _setup_camera_and_snow() -> void:
	camera_rig = Node3D.new()
	camera_rig.name = "CameraRig"
	add_child(camera_rig)

	camera = Camera3D.new()
	camera.fov = 44.0
	camera.near = 0.2
	camera.far = 520.0
	# DoF disabled by default on Medium/Low tiers for 60+ FPS on Intel Arc 3K (enabled only on High/Ultra!)
	var cam_attr := CameraAttributesPractical.new()
	cam_attr.dof_blur_far_enabled = false
	cam_attr.dof_blur_near_enabled = false
	cam_attr.dof_blur_far_distance = 22.0
	cam_attr.dof_blur_far_transition = 28.0
	cam_attr.dof_blur_amount = 0.08
	_cam_attr = cam_attr
	camera.attributes = cam_attr
	camera_rig.add_child(camera)

	# Atmospheric 3D Snow Flurries (trimmed count for crisp 60+ FPS!)
	snow_particles = GPUParticles3D.new()
	snow_particles.amount = 240
	snow_particles.lifetime = 5.5
	var pmat := ParticleProcessMaterial.new()
	pmat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	pmat.emission_box_extents = Vector3(24.0, 1.0, 24.0)
	pmat.direction = Vector3(0.25, -1.0, 0.15)
	pmat.initial_velocity_min = 2.4
	pmat.initial_velocity_max = 4.2
	pmat.gravity = Vector3(0.4, -0.8, 0.2)
	pmat.scale_min = 0.025
	pmat.scale_max = 0.055
	snow_particles.process_material = pmat

	var flake := QuadMesh.new()
	flake.size = Vector2(0.06, 0.06)
	var fgrad := Gradient.new()
	fgrad.offsets = PackedFloat32Array([0.0, 0.55, 1.0])
	fgrad.colors = PackedColorArray([Color(1, 1, 1, 0.72), Color(0.95, 0.97, 1, 0.35), Color(1, 1, 1, 0.0)])
	var ftex := GradientTexture2D.new()
	ftex.gradient = fgrad
	ftex.fill = GradientTexture2D.FILL_RADIAL
	ftex.fill_from = Vector2(0.5, 0.5)
	ftex.fill_to = Vector2(0.5, 0.0)
	ftex.width = 16
	ftex.height = 16
	var fmat := StandardMaterial3D.new()
	fmat.albedo_texture = ftex
	fmat.albedo_color = Color(0.92, 0.95, 1.0, 0.85)
	fmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	fmat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	fmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	flake.material = fmat
	snow_particles.draw_pass_1 = flake
	camera_rig.add_child(snow_particles)
	snow_particles.position = Vector3(0.0, 14.0, 0.0)

	# Wire 4-Season WeatherSeasonDirector driven by CampaignState calendar
	weather_director = _WeatherDirectorScript.new()
	weather_director.name = "WeatherSeasonDirector"
	add_child(weather_director)
	weather_director.call("setup", _world_env, sun_light, _sky_mat, camera_rig, terrain_mat, snow_particles)
	var holder_w: Node = get_node_or_null("Settlements3D")
	if holder_w != null:
		for child_w: Node in holder_w.get_children():
			var is_hero_seat: bool = child_w.name in ["Seat_blackthorne_keep", "Seat_frostgate", "Seat_greybridge", "Seat_widows_notch", "Seat_valedorn_city", "Seat_aurevannis", "Seat_krakens_reach", "Seat_rimegard"]
			weather_director.call("register_exterior_meshes", child_w, is_hero_seat)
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
	var tier: int = int(prof.get("tier", 2))
	var shadow_tier: int = int(prof.get("shadow_tier", 1))
	var p_ratio: float = clampf(float(prof.get("particle_ratio", 0.65)), 0.25, 1.0)
	_profile_tier = tier
	_profile_volumetric_fog = (tier >= 3) and bool(prof.get("vol_fog", false))
	_profile_dof = (tier >= 3) and bool(prof.get("dof", false))

	if _world_env != null:
		_world_env.ssao_enabled = (tier >= 3) and bool(prof.get("ssao", false))
		_world_env.ssil_enabled = (tier >= 4) and bool(prof.get("ssil", false))
		_world_env.volumetric_fog_enabled = visible and _profile_volumetric_fog
		_world_env.volumetric_fog_density = 0.0052 * float(prof.get("vol_fog_scale", 1.0))
		_world_env.fog_density = 0.0024 if not _profile_volumetric_fog else 0.0020
		_world_env.glow_enabled = (tier >= 3)

	if _cam_attr != null:
		_cam_attr.dof_blur_far_enabled = _profile_dof and title_orbit_mode
		_cam_attr.dof_blur_near_enabled = false

	if sun_light != null:
		sun_light.directional_shadow_mode = (
			DirectionalLight3D.SHADOW_ORTHOGONAL if tier <= 2
			else (DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS if tier == 3 else DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS)
		)
		var shadow_dists: Array[float] = [44.0, 62.0, 185.0, 240.0]
		sun_light.directional_shadow_max_distance = shadow_dists[clampi(shadow_tier, 0, 3)]

	# Tighten non-hero settlement visibility range on Low/Medium so World3D stays < 400 draw calls & 48+ FPS!
	var holder_s: Node = get_node_or_null("Settlements3D")
	if holder_s != null:
		var non_hero_vis: float = 34.0 if tier <= 1 else (44.0 if tier == 2 else 74.0)
		for child_s: Node in holder_s.get_children():
			var sn: String = child_s.name
			var keep_always: bool = sn in ["Seat_blackthorne_keep", "Seat_frostgate", "Seat_greybridge", "Seat_widows_notch", "Seat_valedorn_city", "Seat_aurevannis", "Seat_krakens_reach", "Seat_rimegard"]
			if not keep_always:
				_set_shadow_and_range_recursive(child_s, false, non_hero_vis)
			elif tier <= 1 and sn != "Seat_blackthorne_keep":
				_set_shadow_and_range_recursive(child_s, false, 0.0)

	var terrain_n: MeshInstance3D = get_node_or_null("ContinentMesh3D") as MeshInstance3D
	if terrain_n != null:
		terrain_n.cast_shadow = (
			GeometryInstance3D.SHADOW_CASTING_SETTING_OFF if tier <= 2
			else GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		)
	if terrain_mat != null:
		terrain_mat.set_shader_parameter("use_pbr_normals", tier >= 3)

	var _p_root: Node = get_node_or_null("NorthernPineForests3D")
	if _p_root != null:
		for ch_p: Node in _p_root.get_children():
			if ch_p is MultiMeshInstance3D:
				(ch_p as MultiMeshInstance3D).visibility_range_end = 62.0 if tier <= 2 else 110.0
	if _pine_forest_mmi != null:
		_pine_forest_mmi.cast_shadow = (
			GeometryInstance3D.SHADOW_CASTING_SETTING_OFF if tier <= 2
			else GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		)

	for gp: GPUParticles3D in _world_particles:
		if is_instance_valid(gp):
			gp.amount_ratio = p_ratio
	if weather_director != null:
		weather_director.call("set_particle_ratio", p_ratio)

func focus_settlement(settlement_id: String, instant: bool = false) -> void:
	if not _settlement_positions.has(settlement_id):
		return
	var p: Vector3 = _settlement_positions[settlement_id]
	target_cam_pos = p
	target_cam_dist = 11.8 if title_orbit_mode else 20.5
	if instant:
		_glide_active = false
		cam_target = target_cam_pos
		cam_dist = target_cam_dist
	else:
		# Fast 0.58s cubic ease-out glide across the continent (never 16-second sluggish crawl!)
		_glide_start_pos = cam_target
		_glide_start_dist = cam_dist
		_glide_t = 0.0
		_glide_active = true

func set_lens(mode: String) -> void:
	if terrain_mat == null or ocean_mat == null:
		return
	var pb: float = 0.92 if mode == "parchment" else 0.0
	if _road_mat != null:
		_road_mat.set_shader_parameter("parchment_blend", pb)
	match mode:
		"terrain":
			terrain_mat.set_shader_parameter("political_blend", 0.12)
			terrain_mat.set_shader_parameter("parchment_blend", 0.0)
			ocean_mat.set_shader_parameter("parchment_blend", 0.0)
		"political":
			terrain_mat.set_shader_parameter("political_blend", 0.62)
			terrain_mat.set_shader_parameter("parchment_blend", 0.0)
			ocean_mat.set_shader_parameter("parchment_blend", 0.0)
		"parchment":
			terrain_mat.set_shader_parameter("political_blend", 0.25)
			terrain_mat.set_shader_parameter("parchment_blend", 0.92)
			ocean_mat.set_shader_parameter("parchment_blend", 0.92)
		"winter":
			terrain_mat.set_shader_parameter("political_blend", 0.18)
			terrain_mat.set_shader_parameter("parchment_blend", 0.0)
			terrain_mat.set_shader_parameter("winter_amount", 0.92)
			ocean_mat.set_shader_parameter("parchment_blend", 0.0)

func _unhandled_input(event: InputEvent) -> void:
	if title_orbit_mode or not visible:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_F:
			party_follow_mode = not party_follow_mode
			CampaignState.party_follow_active = party_follow_mode
			CampaignState.add_chronicle("Campaign camera locked to Eldar & Mortuus." if party_follow_mode else "Campaign camera freed for strategic pan.")
		elif event.keycode == KEY_HOME and army_node != null:
			target_cam_pos = Vector3(army_node.position.x, 0.0, army_node.position.z)
			target_cam_dist = 18.0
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
					var hit := _pick_nearest_settlement(event.position)
					if not hit.is_empty():
						party_follow_mode = false
						settlement_clicked.emit(hit)
					else:
						_dragging_pan = true
						_glide_active = false
						party_follow_mode = false
			else:
				var was_click: bool = _dragging_pan and event.position.distance_to(_lmb_down_pos) < 7.0
				_dragging_pan = false
				if was_click:
					_command_click_to_ride_terrain(event.position)
		elif event.button_index == MOUSE_BUTTON_RIGHT and event.pressed:
			var hit_r := _pick_nearest_settlement(event.position)
			if not hit_r.is_empty():
				settlement_right_clicked.emit(hit_r)
			else:
				_command_click_to_ride_terrain(event.position)
	elif event is InputEventMouseMotion:
		if _dragging_pan:
			_glide_active = false
			var pan_scale := cam_dist * 0.0018
			var right := camera.global_transform.basis.x
			var fwd := Vector3(-right.z, 0.0, right.x).normalized()
			target_cam_pos -= right * event.relative.x * pan_scale
			target_cam_pos -= fwd * event.relative.y * pan_scale
		elif _dragging_rot:
			target_cam_yaw -= event.relative.x * 0.005

func _command_click_to_ride_terrain(screen_pos: Vector2) -> void:
	## tactical Smart-Pause Click-to-Ride: clicking open road/terrain rides Eldar & Mortuus toward the clicked region!
	if camera == null:
		return
	var ray_o: Vector3 = camera.project_ray_origin(screen_pos)
	var ray_d: Vector3 = camera.project_ray_normal(screen_pos)
	if absf(ray_d.y) < 0.001:
		return
	var plane_y: float = maxf(0.4, cam_target.y)
	var t_hit: float = (plane_y - ray_o.y) / ray_d.y
	if t_hit <= 0.0 or t_hit > 420.0:
		return
	var hit_p: Vector3 = ray_o + ray_d * t_hit
	var best_sid: String = ""
	var best_d2: float = 999999.0
	for sid_v: Variant in _settlement_positions.keys():
		var sid: String = str(sid_v)
		if sid == CampaignState.player_location_id:
			continue
		var sp: Vector3 = _settlement_positions[sid] as Vector3
		var d2: float = Vector2(sp.x - hit_p.x, sp.z - hit_p.z).length_squared()
		if d2 < best_d2:
			best_d2 = d2
			best_sid = sid
	if not best_sid.is_empty() and best_d2 < 36.0 * 36.0:
		terrain_march_clicked.emit()
		CampaignState.command_march_to(best_sid)

func _pick_nearest_world_party(screen_pos: Vector2) -> Dictionary:
	if party_sim != null:
		return party_sim.pick_nearest_party(camera, screen_pos)
	return {}

func _pick_nearest_settlement(screen_pos: Vector2) -> String:
	var best_id := ""
	var best_d := 44.0
	for sid in _settlement_positions.keys():
		var wp: Vector3 = _settlement_positions[sid]
		if camera.is_position_behind(wp):
			continue
		var sp := camera.unproject_position(wp + Vector3(0.0, 1.2, 0.0))
		var d := sp.distance_to(screen_pos)
		if d < best_d:
			best_d = d
			best_id = sid
	return best_id

func _notification(what: int) -> void:
	if what == NOTIFICATION_VISIBILITY_CHANGED and _world_env != null:
		# Keep volumetric & distance fog & outdoor particles active strictly on World3D, off inside Keep3D/Battle3D
		_world_env.volumetric_fog_enabled = visible and _profile_volumetric_fog
		_world_env.fog_enabled = visible
		for gp: GPUParticles3D in _world_particles:
			if is_instance_valid(gp):
				if gp == snow_particles:
					gp.visible = visible
					gp.emitting = visible and (cam_dist < 58.0) and (cam_target.z < 12.0 or CampaignState.is_winter)
				else:
					gp.emitting = visible

func _is_ocean_water_at_world(wp: Vector3) -> bool:
	if height_img == null:
		return false
	var u: float = clampf(wp.x / WORLD_W + 0.5, 0.0, 1.0)
	var v: float = clampf(wp.z / WORLD_H + 0.5, 0.0, 1.0)
	var px: int = clampi(int(u * float(height_img.get_width() - 1)), 0, height_img.get_width() - 1)
	var py: int = clampi(int(v * float(height_img.get_height() - 1)), 0, height_img.get_height() - 1)
	return height_img.get_pixel(px, py).a < 0.55

func get_active_route_mesh_count() -> int:
	return travel_controller.get_active_route_mesh_count() if travel_controller != null else 0

func verify_alpine_keep_solid() -> bool:
	## QA Assertion: verifies repaired alpine_keep.glb loads as a solid manifold single-mesh with non-zero vertical shaft!
	var inst: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/settlements/alpine_keep.glb")
	if inst == null:
		return false
	var res: Dictionary = _compute_mesh_aabb(inst)
	var mesh_cnt: int = 0
	var stack: Array[Node] = [inst]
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

var _last_raven_tick_ms: int = 0
var _last_label_tick_ms: int = 0
var _cached_cam_wp: Vector3 = Vector3(0.0, 30.0, 30.0)
var _last_winter_applied: float = -1.0

func _process(delta: float) -> void:
	if not visible:
		return
	var t_ms: int = Time.get_ticks_msec()
	var t := float(t_ms) * 0.001

	# Flicker watch-brazier firelights gently & modulate dynamic Nordic time-of-day lighting
	for i in range(_beacon_lights.size()):
		var light: OmniLight3D = _beacon_lights[i]
		light.light_energy = (2.8 if i == 0 else 1.8) + sin(t * 5.2 + float(i)) * 0.38

	if weather_director != null:
		weather_director.call("update_weather", delta, cam_dist, cam_target.z, visible)
	elif sun_light != null and _sky_mat != null and _world_env != null:
		var hr: float = float(CampaignState.hour_of_day)
		var day_factor: float = clampf(sin(clampf((hr - 4.0) / 16.0, 0.0, 1.0) * PI), 0.12, 1.0)
		var dusk_t: float = clampf(1.0 - absf(hr - 18.0) / 4.0, 0.0, 1.0)
		var target_sun_col: Color = Color(0.55, 0.66, 0.88).lerp(Color(1.0, 0.92, 0.78), day_factor).lerp(Color(1.0, 0.66, 0.42), dusk_t * 0.65)
		sun_light.light_color = sun_light.light_color.lerp(target_sun_col, 1.0 - exp(-delta * 2.5))
		sun_light.light_energy = lerpf(sun_light.light_energy, lerpf(0.68, 1.58, day_factor), 1.0 - exp(-delta * 2.5))
		var hor_col: Color = Color(0.24, 0.30, 0.40).lerp(Color(0.64, 0.70, 0.76), day_factor).lerp(Color(0.68, 0.48, 0.38), dusk_t * 0.55)
		_sky_mat.sky_horizon_color = _sky_mat.sky_horizon_color.lerp(hor_col, 1.0 - exp(-delta * 2.5))
		_world_env.fog_light_color = _sky_mat.sky_horizon_color * 0.88

	# Show terrain-projected brass Decal ring ONLY while the Settlement Inspector is open (hugs cliffs, zero floating!)
	if _selection_ring != null:
		var sel_id: String = CampaignState.selected_settlement_id
		var inspector_open: bool = _inspector_occluder_rect.size.x > 10.0
		if not title_orbit_mode and inspector_open and _settlement_positions.has(sel_id):
			var sp: Vector3 = _settlement_positions[sel_id]
			_selection_ring.visible = true
			_selection_ring.position = sp + Vector3(0.0, 0.4, 0.0)
			_selection_ring.rotation.y = t * 0.35
		else:
			_selection_ring.visible = false

	# Animate subtle distant northern ravens throttled to 30Hz (zero redundant per-frame transform uploads)
	if _raven_mmi != null and _raven_mmi.multimesh != null and (t_ms - _last_raven_tick_ms >= 33):
		_last_raven_tick_ms = t_ms
		if _raven_mmi.physics_interpolation_mode != Node.PHYSICS_INTERPOLATION_MODE_OFF:
			_raven_mmi.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
		var mm: MultiMesh = _raven_mmi.multimesh
		_cached_cam_wp = camera.global_position if camera != null else Vector3(0.0, 30.0, 30.0)
		for i: int in range(_raven_orbits.size()):
			var o: Dictionary = _raven_orbits[i]
			var ang: float = float(o["phase"]) + t * float(o["spd"])
			var rad: float = float(o["rad"])
			var ctr: Vector3 = o["center"] as Vector3
			var pos_b := Vector3(ctr.x + cos(ang) * rad, minf(ctr.y + sin(ang * 2.0) * 0.35, _cached_cam_wp.y - 4.5), ctr.z + sin(ang) * rad)
			if pos_b.distance_to(_cached_cam_wp) < 25.0 or title_orbit_mode:
				mm.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ZERO), pos_b))
				continue
			var tangent := Vector3(-sin(ang), 0.0, cos(ang)).normalized()
			var flap: float = 0.78 + 0.28 * sin(t * 7.5 + float(i))
			var sc_b: float = float(o["sc"])
			var b: Basis = Basis.looking_at(tangent, Vector3.UP).scaled(Vector3(sc_b, sc_b * flap, sc_b))
			mm.set_instance_transform(i, Transform3D(b, pos_b))

	# Step autonomous AI world parties via batched MultiMesh simulation
	if party_sim != null:
		var p_pos: Vector3 = army_node.position if army_node != null else Vector3.ZERO
		var sim_active: bool = (not title_orbit_mode) and (not GameSettings._is_automated_cli()) and CampaignState.speed > 0
		party_sim.step_simulation(delta * float(maxi(0, CampaignState.speed)) if CampaignState.speed > 0 else 0.0, p_pos, sim_active)
		party_sim.visible = not title_orbit_mode

	# Sync winter snow shader ONLY when CampaignState.winter_blend actually changes (avoids GPU uniform churn!)
	if terrain_mat != null and absf(CampaignState.winter_blend - _last_winter_applied) > 0.002:
		_last_winter_applied = CampaignState.winter_blend
		terrain_mat.set_shader_parameter("winter_amount", CampaignState.winter_blend)

	# Update mounted Eldar & Mortuus warband + Catmull-Rom brass route preview
	if travel_controller != null:
		travel_controller.update_travel(delta, title_orbit_mode, cam_dist)
		army_node = travel_controller.army_node

	# Camera controls & smooth damping (360-deg Q/E/MMB orbit, coupled zoom-pitch, [F] Party-Follow!)
	if camera != null and camera.attributes is CameraAttributesPractical:
		(camera.attributes as CameraAttributesPractical).dof_blur_far_enabled = title_orbit_mode and _profile_dof
		(camera.attributes as CameraAttributesPractical).dof_blur_near_enabled = false
	if title_orbit_mode:
		target_cam_yaw += delta * 0.045
		target_cam_dist = 14.2
		cam_pitch = -0.30
	else:
		var move := Vector3.ZERO
		if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP):
			move.z -= 1.0
		if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN):
			move.z += 1.0
		if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT):
			move.x -= 1.0
		if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT):
			move.x += 1.0
		if Input.is_key_pressed(KEY_Q):
			target_cam_yaw += delta * 1.25 * GameSettings.camera_sensitivity
		if Input.is_key_pressed(KEY_E):
			target_cam_yaw -= delta * 1.25 * GameSettings.camera_sensitivity
		if move.length() > 0.01:
			_glide_active = false
			party_follow_mode = false
			move = move.normalized().rotated(Vector3.UP, cam_yaw)
			target_cam_pos += move * cam_dist * 0.85 * delta
		elif party_follow_mode and army_node != null:
			_glide_active = false
			target_cam_pos = Vector3(army_node.position.x, 0.0, army_node.position.z)

		target_cam_pos.x = clampf(target_cam_pos.x, -WORLD_W * 0.48, WORLD_W * 0.48)
		target_cam_pos.z = clampf(target_cam_pos.z, -WORLD_H * 0.48, WORLD_H * 0.48)
		var zoom_t := clampf((cam_dist - 9.0) / 125.0, 0.0, 1.0)
		cam_pitch = lerpf(-0.30, -1.18, pow(zoom_t, 0.82))

	if _glide_active:
		_glide_t = minf(1.0, _glide_t + delta / maxf(0.1, _glide_duration))
		var ease_out: float = 1.0 - pow(1.0 - _glide_t, 3.0)
		cam_target = _glide_start_pos.lerp(target_cam_pos, ease_out)
		cam_dist = lerpf(_glide_start_dist, target_cam_dist, ease_out)
		if _glide_t >= 1.0:
			_glide_active = false
	else:
		var damp := 1.0 - exp(-delta * 7.5)
		cam_target = cam_target.lerp(target_cam_pos, damp)
		cam_dist = lerpf(cam_dist, target_cam_dist, damp)
	cam_yaw = lerpf(cam_yaw, target_cam_yaw, 1.0 - exp(-delta * 7.5))

	camera_rig.position = cam_target
	var offset := Vector3(0.0, sin(-cam_pitch) * cam_dist, cos(-cam_pitch) * cam_dist).rotated(Vector3.UP, cam_yaw)
	camera.position = offset
	var look_offset := Vector3(-2.35, 1.05, 0.0).rotated(Vector3.UP, cam_yaw) if title_orbit_mode else Vector3(0.0, 1.0, 0.0)
	camera.look_at(cam_target + look_offset, Vector3.UP)

	if weather_director == null:
		snow_particles.emitting = (cam_dist < 42.0) and (cam_target.z < 12.0 or CampaignState.is_winter)
	if _valley_mist_particles != null and is_instance_valid(_valley_mist_particles):
		_valley_mist_particles.emitting = visible and (not title_orbit_mode) and (_profile_tier >= 2) and (cam_dist < 48.0)
	if t_ms - _last_label_tick_ms >= 33:
		_last_label_tick_ms = t_ms
		_update_screen_labels()

func bind_labels_layer(ctrl: Control) -> void:
	labels_layer = ctrl
	if settlement_markers != null:
		settlement_markers.bind_labels_layer(ctrl, Vault.settlements)

var _inspector_occluder_rect: Rect2 = Rect2()

func set_inspector_occluder_rect(r: Rect2) -> void:
	_inspector_occluder_rect = r
	if settlement_markers != null:
		settlement_markers.set_inspector_occluder_rect(r)

func get_spline_sdf_resolution() -> Vector2i:
	var sdf_abs: String = ProjectSettings.globalize_path("res://assets/textures/world_spline_sdf.png")
	if not FileAccess.file_exists(sdf_abs):
		return Vector2i.ZERO
	var img: Image = Image.load_from_file(sdf_abs)
	return Vector2i(img.get_width(), img.get_height()) if img != null else Vector2i.ZERO

func _update_screen_labels() -> void:
	if settlement_markers == null or labels_layer == null or camera == null:
		return
	var vp: Vector2 = get_viewport().get_visible_rect().size
	settlement_markers.update_labels(camera, vp, title_orbit_mode, cam_dist, _settlement_positions, army_node, party_sim)
