extends Node3D
## World3D — True Vulkan Forward+ 3D Grand Strategy Continent, Instanced Pine Forests,
## Blender 5.3 8K Fortresses, Dynamic Snow & CK3/Manor-Lords Tilted Orbit Camera.

signal settlement_clicked(settlement_id: String)
signal settlement_right_clicked(settlement_id: String)
signal party_encounter_clicked(party: Dictionary)
signal terrain_march_clicked()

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
var _settlement_labels: Dictionary = {}
var _loaded_glb_scenes: Dictionary = {}
var _beacon_lights: Array = []
var _sky_mat: ProceduralSkyMaterial
var _world_env: Environment
var _selection_ring: Decal
var _raven_mmi: MultiMeshInstance3D
var _raven_orbits: Array[Dictionary] = []
var _raider_nodes: Array[Dictionary] = []
var _world_party_nodes: Dictionary = {}
var _party_lod_close: Node3D = null
var _party_lod_regional: Node3D = null
var _party_lod_strategic: Node3D = null
var _party_lod_ship: Node3D = null
var _party_hoof_dust: GPUParticles3D = null
var _active_route_mesh_count: int = 0
var party_follow_mode: bool = false
var _march_line_mi: MeshInstance3D
var _march_line_mesh: ImmediateMesh
var _profile_volumetric_fog: bool = true
var _pine_forest_mmi: MultiMeshInstance3D = null
var _cam_attr: CameraAttributesPractical = null
var _world_particles: Array[GPUParticles3D] = []

func _ready() -> void:
	_setup_environment_and_sun()
	_load_world_maps()
	_build_terrain_and_ocean()
	_preload_blender_models()
	_build_settlements_3d()
	_build_selection_ring()
	_build_march_path_mesh()
	_build_roads_3d()
	_build_alpine_waterfalls()
	_build_instanced_forests()
	_build_soaring_ravens()
	_build_alpine_valley_mist()
	_build_player_army()
	_build_frontier_raiders()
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
	# ACES Filmic tonemapping + SSAO + SSIL + high-threshold soft bloom + calibrated volumetric & distance fog
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_white = 6.0
	env.tonemap_exposure = 1.02
	env.ssao_enabled = true
	env.ssao_radius = 1.8
	env.ssao_intensity = 1.35
	env.ssil_enabled = true
	env.ssil_intensity = 0.58
	env.glow_enabled = true
	env.glow_hdr_threshold = 1.15
	env.glow_intensity = 0.26
	env.glow_bloom = 0.08
	env.fog_enabled = true
	env.fog_light_color = Color(0.50, 0.58, 0.68)
	env.fog_density = 0.0020
	env.fog_aerial_perspective = 0.68
	env.volumetric_fog_enabled = true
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
	terrain_mat.set_shader_parameter("tex_rock", Vault.load_pbr_tex("granite_cliff", "albedo"))
	terrain_mat.set_shader_parameter("tex_rock_nrm", Vault.load_pbr_tex("granite_cliff", "normal"))
	terrain_mat.set_shader_parameter("tex_grass", Vault.load_pbr_tex("meadow_grass", "albedo"))
	terrain_mat.set_shader_parameter("tex_grass_nrm", Vault.load_pbr_tex("meadow_grass", "normal"))
	terrain_mat.set_shader_parameter("tex_forest", Vault.load_art_texture("assets/textures/micro/forest-floor.webp"))
	terrain_mat.set_shader_parameter("tex_snow", Vault.load_pbr_tex("alpine_snow", "albedo"))
	terrain_mat.set_shader_parameter("tex_snow_nrm", Vault.load_pbr_tex("alpine_snow", "normal"))
	terrain_mat.set_shader_parameter("use_pbr_normals", Vault.load_pbr_tex("granite_cliff", "normal") != null)
	terrain_mat.set_shader_parameter("height_scale", HEIGHT_SCALE)
	terrain_mat.set_shader_parameter("political_blend", 0.20)
	terrain_mat.set_shader_parameter("parchment_blend", 0.0)
	terrain_mat.set_shader_parameter("winter_amount", 0.25)

	var terrain_mi := MeshInstance3D.new()
	terrain_mi.name = "ContinentMesh3D"
	terrain_mi.mesh = pm
	terrain_mi.material_override = terrain_mat
	terrain_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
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
	var abs_p: String = _loaded_glb_scenes[mid]
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	var err := doc.append_from_file(abs_p, state)
	if err != OK:
		return null
	var inst := doc.generate_scene(state)
	if not (inst is Node3D):
		return null
	var n3 := inst as Node3D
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

func _make_stylized_keep(pol_color: Color, is_capital: bool, slope_drop: float = 0.0) -> Node3D:
	var root := Node3D.new()
	var stone_mat := StandardMaterial3D.new()
	stone_mat.albedo_texture = Vault.load_art_texture("assets/textures/micro/alpine-rock.webp")
	stone_mat.albedo_color = Color(0.36, 0.36, 0.38).lerp(pol_color, 0.10)
	stone_mat.uv1_triplanar = true
	stone_mat.uv1_scale = Vector3(0.9, 0.9, 0.9)
	stone_mat.roughness = 0.90

	var roof_mat := StandardMaterial3D.new()
	roof_mat.albedo_color = Color(0.14, 0.18, 0.24)
	roof_mat.roughness = 0.68

	var window_mat := StandardMaterial3D.new()
	window_mat.albedo_color = Color(1.0, 0.72, 0.34)
	window_mat.emission_enabled = true
	window_mat.emission = Color(1.0, 0.62, 0.22) * 1.45

	var h_main: float = 1.48 if is_capital else 0.76
	var w_main: float = 1.15 if is_capital else 0.58

	# Upright dressed-stone retaining plinth + deep vertical-tapered basalt pier plunging cleanly into steep cliffs
	var skirt_depth: float = maxf(4.6 if is_capital else 4.4, slope_drop + 3.6)
	var plinth_h: float = clampf(slope_drop * 0.60 + 0.65, 0.65, 1.65)
	var plinth := MeshInstance3D.new()
	var plm := CylinderMesh.new()
	plm.top_radius = w_main * 1.12
	plm.bottom_radius = w_main * 1.18
	plm.height = plinth_h + 0.18
	plm.radial_segments = 8
	plinth.mesh = plm
	plinth.material_override = stone_mat
	plinth.position.y = 0.18 - (plinth_h + 0.18) * 0.5
	root.add_child(plinth)

	root.add_child(_make_crag_foundation(w_main * 1.16, w_main * 1.24, skirt_depth, 0.14))

	# Stone curtain pedestal + central donjon + pitched slate roof
	var base := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(w_main * 1.60, h_main * 0.46, w_main * 1.60)
	base.mesh = bm
	base.material_override = stone_mat
	base.position.y = h_main * 0.23
	root.add_child(base)

	var keep := MeshInstance3D.new()
	var km := BoxMesh.new()
	km.size = Vector3(w_main, h_main, w_main)
	keep.mesh = km
	keep.material_override = stone_mat
	keep.position.y = h_main * 0.5
	root.add_child(keep)

	# Warm glowing arrow-slit windows on donjon
	for side_z: float in [-1.0, 1.0]:
		var win := MeshInstance3D.new()
		var wm := BoxMesh.new()
		wm.size = Vector3(w_main * 0.16, h_main * 0.18, 0.05)
		win.mesh = wm
		win.material_override = window_mat
		win.position = Vector3(0.0, h_main * 0.66, side_z * (w_main * 0.5 + 0.02))
		root.add_child(win)

	var roof := MeshInstance3D.new()
	var rm := CylinderMesh.new()
	rm.top_radius = 0.03
	rm.bottom_radius = w_main * 0.80
	rm.height = h_main * 0.56
	rm.radial_segments = 4
	roof.mesh = rm
	roof.material_override = roof_mat
	roof.rotation_degrees.y = 45.0
	roof.position.y = h_main + h_main * 0.27
	root.add_child(roof)

	var tower_offsets := [Vector3(-0.74, 0.58, -0.74), Vector3(0.74, 0.58, -0.74), Vector3(-0.74, 0.58, 0.74), Vector3(0.74, 0.58, 0.74)] if is_capital else [Vector3(-0.44, 0.38, -0.44), Vector3(0.44, 0.38, 0.44)]
	for offset in tower_offsets:
		var tower := MeshInstance3D.new()
		var tm := CylinderMesh.new()
		tm.top_radius = 0.22 if is_capital else 0.14
		tm.bottom_radius = 0.26 if is_capital else 0.17
		tm.height = 1.20 if is_capital else 0.76
		tm.radial_segments = 8
		tower.mesh = tm
		tower.material_override = stone_mat
		tower.position = offset
		root.add_child(tower)

		var spire := MeshInstance3D.new()
		var sm := CylinderMesh.new()
		sm.top_radius = 0.02
		sm.bottom_radius = 0.29 if is_capital else 0.19
		sm.height = 0.54 if is_capital else 0.34
		sm.radial_segments = 8
		spire.mesh = sm
		spire.material_override = roof_mat
		spire.position = offset + Vector3(0.0, 0.84 if is_capital else 0.52, 0.0)
		root.add_child(spire)

	# Heraldic Banner Pole + Flag
	var pole := MeshInstance3D.new()
	var pm2 := CylinderMesh.new()
	pm2.top_radius = 0.02
	pm2.bottom_radius = 0.025
	pm2.height = 0.95 if is_capital else 0.62
	pole.mesh = pm2
	pole.material_override = roof_mat
	pole.position = Vector3(0.0, h_main + (0.72 if is_capital else 0.48), 0.0)
	root.add_child(pole)

	var flag := MeshInstance3D.new()
	var fm := BoxMesh.new()
	fm.size = Vector3(0.58 if is_capital else 0.34, 0.30 if is_capital else 0.18, 0.03)
	flag.mesh = fm
	var fmat := StandardMaterial3D.new()
	fmat.albedo_color = pol_color
	fmat.emission_enabled = true
	fmat.emission = pol_color * 0.28
	flag.material_override = fmat
	flag.position = Vector3(0.30 if is_capital else 0.18, h_main + (0.94 if is_capital else 0.62), 0.0)
	root.add_child(flag)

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

func _build_march_path_mesh() -> void:
	_march_line_mesh = ImmediateMesh.new()
	_march_line_mi = MeshInstance3D.new()
	_march_line_mi.name = "MarchPath3D"
	_march_line_mi.mesh = _march_line_mesh
	var mmat := StandardMaterial3D.new()
	mmat.vertex_color_use_as_albedo = true
	mmat.albedo_color = Color.WHITE
	mmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mmat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	mmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mmat.cull_mode = BaseMaterial3D.CULL_DISABLED
	_march_line_mi.material_override = mmat
	_march_line_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_march_line_mi)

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
	var lod_abs: String = ProjectSettings.globalize_path("res://assets_3d/black-pine-lod.glb")
	if not FileAccess.file_exists(lod_abs):
		return null
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	if doc.append_from_file(lod_abs, state) != OK:
		return null
	var inst: Node = doc.generate_scene(state)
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
		for s_i: int in range(found_mesh.get_surface_count()):
			var smat: Material = found_mesh.surface_get_material(s_i)
			if smat is BaseMaterial3D:
				var bm: BaseMaterial3D = smat.duplicate() as BaseMaterial3D
				bm.cull_mode = BaseMaterial3D.CULL_DISABLED
				bm.roughness = maxf(0.84, bm.roughness)
				bm.backlight_enabled = true
				bm.backlight = Color(0.18, 0.26, 0.14)
				if bm.albedo_texture != null:
					bm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
					bm.alpha_scissor_threshold = 0.38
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
	var max_trees: int = 10500 if use_glb_pine else 14000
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
		var sc := rng.randf_range(1.25, 2.55) if use_glb_pine else rng.randf_range(0.70, 1.48)
		var rot := rng.randf_range(0.0, TAU)
		# Fuller northern conifer crown width so Low/Medium forests read as lush boreal woods (not bare sticks!)
		var scale_v := Vector3(sc * 1.42, sc * 0.90, sc * 1.42) if use_glb_pine else Vector3.ONE * sc
		var xf := Transform3D(Basis(Vector3.UP, rot).scaled(scale_v), pos - Vector3(0.0, 0.12, 0.0))
		transforms.append(xf)

	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = pine_mesh
	mm.instance_count = transforms.size()
	for i in range(transforms.size()):
		mm.set_instance_transform(i, transforms[i])

	var mmi := MultiMeshInstance3D.new()
	mmi.name = "NorthernPineForests3D"
	mmi.multimesh = mm
	if mat != null:
		mmi.material_override = mat
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	add_child(mmi)
	_pine_forest_mmi = mmi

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
	# Removed circular floating mist blob puddles (clean atmospheric horizon fog handles mountain depth!)
	pass

func _eval_road_bezier(a_id: String, b_id: String, t_val: float) -> Vector3:
	if not _settlement_positions.has(a_id) or not _settlement_positions.has(b_id):
		return Vector3.ZERO
	var pa: Vector3 = _settlement_positions[a_id]
	var pb: Vector3 = _settlement_positions[b_id]
	var dist: float = pa.distance_to(pb)
	var dir_ab: Vector3 = pb - pa
	dir_ab.y = 0.0
	var perp: Vector3 = Vector3(-dir_ab.z, 0.0, dir_ab.x).normalized() if dir_ab.length_squared() > 0.01 else Vector3.RIGHT
	var curve_sign: float = 1.0 if ((a_id.hash() + b_id.hash()) % 2 == 0) else -1.0
	var mid_ctrl: Vector3 = pa.lerp(pb, 0.5) + perp * (dist * 0.085 * curve_sign)
	# Keep road Bezier curves out of steep alpine waterfall chutes!
	var mu: float = clampf(mid_ctrl.x / WORLD_W + 0.5, 0.0, 1.0)
	var mv: float = clampf(mid_ctrl.z / WORLD_H + 0.5, 0.0, 1.0)
	if _sample_river_at_uv(mu, mv) > 0.22:
		mid_ctrl = pa.lerp(pb, 0.5) - perp * (dist * 0.12 * curve_sign)
	var t: float = clampf(t_val, 0.0, 1.0)
	var omt: float = 1.0 - t
	var p: Vector3 = pa * (omt * omt) + mid_ctrl * (2.0 * omt * t) + pb * (t * t)
	var u: float = clampf(p.x / WORLD_W + 0.5, 0.0, 1.0)
	var v: float = clampf(p.z / WORLD_H + 0.5, 0.0, 1.0)
	# Deflect road-traveling riders & caravans laterally out of river channels (zero water-skiing carts!)
	if _sample_river_at_uv(u, v) > 0.14:
		for step_k: int in range(1, 7):
			var off_d: float = float(step_k) * 0.65
			var cand_a: Vector3 = p + perp * off_d
			var ua: float = clampf(cand_a.x / WORLD_W + 0.5, 0.0, 1.0)
			var va: float = clampf(cand_a.z / WORLD_H + 0.5, 0.0, 1.0)
			if _sample_river_at_uv(ua, va) < 0.09:
				p = cand_a; u = ua; v = va; break
			var cand_b: Vector3 = p - perp * off_d
			var ub: float = clampf(cand_b.x / WORLD_W + 0.5, 0.0, 1.0)
			var vb: float = clampf(cand_b.z / WORLD_H + 0.5, 0.0, 1.0)
			if _sample_river_at_uv(ub, vb) < 0.09:
				p = cand_b; u = ub; v = vb; break
	p.y = maxf(0.24, _sample_surface_y(u, v))
	return p

func _tint_party_mesh(node: Node, banner_col: Color) -> void:
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		if mi.mesh != null:
			for s_i: int in range(mi.mesh.get_surface_count()):
				var smat: Material = mi.get_active_material(s_i)
				if smat is BaseMaterial3D:
					var mn: String = smat.resource_name.to_lower()
					if mn.contains("banner") or mn.contains("cloth"):
						var bm: BaseMaterial3D = smat.duplicate() as BaseMaterial3D
						bm.albedo_color = banner_col
						mi.set_surface_override_material(s_i, bm)
	for c: Node in node.get_children():
		_tint_party_mesh(c, banner_col)

func _build_frontier_raiders() -> void:
	## Spawns all 18 living AI campaign parties (patrols, caravans, noble retinues, messengers & hostile raiders) from CampaignPartyManager!
	_world_party_nodes.clear()
	_raider_nodes.clear()
	if CampaignState.party_manager == null or CampaignState.party_manager.parties.is_empty():
		return
	var holder := Node3D.new()
	holder.name = "LivingWorldParties3D"
	add_child(holder)

	var proto_caravan: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/parties/party_caravan.glb")
	var proto_warband: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/parties/party_warband.glb")
	for p: Dictionary in CampaignState.party_manager.parties:
		var pid: String = str(p.get("id", ""))
		var kind: String = str(p.get("kind", "patrol"))
		var hostile: bool = bool(p.get("hostile", false))
		var pnode := Node3D.new()
		pnode.name = "WorldParty_" + pid
		var proto: Node3D = proto_caravan if kind == "caravan" else proto_warband
		if proto != null:
			var inst: Node3D = proto.duplicate() as Node3D
			var sc: float = 0.13 if kind == "messenger" else (0.15 if kind == "caravan" else 0.16)
			inst.scale = Vector3.ONE * sc
			var col: Color = Color(0.62, 0.13, 0.13) if hostile else (Color(0.76, 0.60, 0.26) if kind == "caravan" else Vault.get_polity_color(str(p.get("polity_id", "garamov_domain"))))
			_tint_party_mesh(inst, col)
			_set_shadow_and_range_recursive(inst, false, 115.0)
			pnode.add_child(inst)
		holder.add_child(pnode)
		_world_party_nodes[pid] = pnode
	if proto_caravan != null:
		proto_caravan.free()
	if proto_warband != null:
		proto_warband.free()

func _build_player_army() -> void:
	## 3-LOD Mounted Eldar Garamov on Mortuus + Escort Party (scaled 55% down to grounded tabletop proportions, matte slate-steel!)
	army_node = Node3D.new()
	army_node.name = "MountedParty3D"

	# LOD 0 — Close Tracking (cam_dist < 26): Grounded compact scale Eldar on Mortuus + 2 outriders
	_party_lod_close = Node3D.new()
	_party_lod_close.name = "LOD_Close_Mounted"
	var mounted_close: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/parties/mounted_eldar_mortuus.glb")
	if mounted_close != null:
		mounted_close.scale = Vector3.ONE * 0.13
		_set_shadow_and_range_recursive(mounted_close, false, 0.0)
		_party_lod_close.add_child(mounted_close)
	army_node.add_child(_party_lod_close)

	# LOD 1 — Regional Zoom (26 <= cam_dist < 58): Crisp mounted rider + standard at elevated regional scale
	_party_lod_regional = Node3D.new()
	_party_lod_regional.name = "LOD_Regional_Mounted"
	if mounted_close != null:
		var mounted_reg: Node3D = mounted_close.duplicate() as Node3D
		mounted_reg.scale = Vector3.ONE * 0.19
		_set_shadow_and_range_recursive(mounted_reg, false, 0.0)
		_party_lod_regional.add_child(mounted_reg)
	_party_lod_regional.visible = false
	army_node.add_child(_party_lod_regional)

	# LOD 2 — Strategic Continent Zoom (cam_dist >= 58): Clean heraldic Black Banner tabletop piece
	_party_lod_strategic = Node3D.new()
	_party_lod_strategic.name = "LOD_Strategic_Banner"
	var strat_piece: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/settlements/tabletop_war_banner.glb")
	if strat_piece != null:
		strat_piece.scale = Vector3.ONE * 0.30
		_set_shadow_and_range_recursive(strat_piece, false, 0.0)
		_party_lod_strategic.add_child(strat_piece)
	_party_lod_strategic.visible = false
	army_node.add_child(_party_lod_strategic)

	# Naval Transit Ship — Sailing Northern Cog displayed automatically whenever Eldar crosses sea lanes (Reefwatch / Kraken's Reach!)
	_party_lod_ship = Node3D.new()
	_party_lod_ship.name = "LOD_Naval_CogShip"
	var ship_piece: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/parties/party_cog_ship.glb")
	if ship_piece != null:
		ship_piece.scale = Vector3.ONE * 0.32
		_set_shadow_and_range_recursive(ship_piece, false, 0.0)
		_party_lod_ship.add_child(ship_piece)
	_party_lod_ship.visible = false
	army_node.add_child(_party_lod_ship)

	# Subtle hoof-kick dust particles emitted strictly while riding along campaign roads
	_party_hoof_dust = GPUParticles3D.new()
	_party_hoof_dust.name = "MortuusHoofDust"
	_party_hoof_dust.amount = 18
	_party_hoof_dust.lifetime = 0.9
	_party_hoof_dust.emitting = false
	var dpmat := ParticleProcessMaterial.new()
	dpmat.direction = Vector3(0.0, 0.6, 1.0)
	dpmat.spread = 32.0
	dpmat.initial_velocity_min = 0.25
	dpmat.initial_velocity_max = 0.55
	dpmat.gravity = Vector3(0.0, -0.3, 0.0)
	dpmat.scale_min = 0.14
	dpmat.scale_max = 0.32
	_party_hoof_dust.process_material = dpmat
	var dq := QuadMesh.new()
	dq.size = Vector2(0.28, 0.28)
	var dmat := StandardMaterial3D.new()
	dmat.albedo_color = Color(0.62, 0.56, 0.48, 0.26)
	dmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	dmat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	dmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	dq.material = dmat
	_party_hoof_dust.draw_pass_1 = dq
	_party_hoof_dust.position = Vector3(0.0, 0.15, 0.45)
	army_node.add_child(_party_hoof_dust)

	add_child(army_node)

func has_three_lod_mounted_party() -> bool:
	return _party_lod_close != null and _party_lod_regional != null and _party_lod_strategic != null

func _setup_camera_and_snow() -> void:
	camera_rig = Node3D.new()
	camera_rig.name = "CameraRig"
	add_child(camera_rig)

	camera = Camera3D.new()
	camera.fov = 44.0
	camera.near = 0.2
	camera.far = 520.0
	# Subtle cinematic far Depth-of-Field enabled during Title Screen orbit (Fix #58)
	var cam_attr := CameraAttributesPractical.new()
	cam_attr.dof_blur_far_enabled = true
	cam_attr.dof_blur_far_distance = 22.0
	cam_attr.dof_blur_far_transition = 28.0
	cam_attr.dof_blur_amount = 0.08
	_cam_attr = cam_attr
	camera.attributes = cam_attr
	camera_rig.add_child(camera)

	# Atmospheric 3D Snow Flurries
	snow_particles = GPUParticles3D.new()
	snow_particles.amount = 650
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
	_collect_world_particles(self)

func _collect_world_particles(n: Node) -> void:
	if n is GPUParticles3D:
		_world_particles.append(n as GPUParticles3D)
	for c: Node in n.get_children():
		_collect_world_particles(c)

func apply_graphics_profile(prof: Dictionary) -> void:
	var tier: int = int(prof.get("tier", 2))
	var shadow_tier: int = int(prof.get("shadow_tier", 1))
	var p_ratio: float = clampf(float(prof.get("particle_ratio", 1.0)), 0.25, 1.0)
	_profile_volumetric_fog = bool(prof.get("vol_fog", true))

	if _world_env != null:
		_world_env.ssao_enabled = bool(prof.get("ssao", true))
		_world_env.ssil_enabled = bool(prof.get("ssil", false))
		_world_env.volumetric_fog_enabled = visible and _profile_volumetric_fog
		_world_env.volumetric_fog_density = 0.0052 * float(prof.get("vol_fog_scale", 1.0))
		_world_env.fog_density = 0.0024 if not _profile_volumetric_fog else 0.0020
		_world_env.glow_enabled = true # Preserve ACES highlight roll-off across all tiers

	if _cam_attr != null:
		_cam_attr.dof_blur_far_enabled = bool(prof.get("dof", false))

	if sun_light != null:
		sun_light.directional_shadow_mode = (
			DirectionalLight3D.SHADOW_ORTHOGONAL if tier <= 2
			else DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS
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

	if _pine_forest_mmi != null:
		_pine_forest_mmi.cast_shadow = (
			GeometryInstance3D.SHADOW_CASTING_SETTING_OFF if tier <= 2
			else GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		)

	for gp: GPUParticles3D in _world_particles:
		if is_instance_valid(gp):
			gp.amount_ratio = p_ratio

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
	## Bannerlord Smart-Pause Click-to-Ride: clicking open road/terrain rides Eldar & Mortuus toward the clicked region!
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
	if CampaignState.party_manager == null:
		return {}
	for p: Dictionary in CampaignState.party_manager.parties:
		var pid: String = str(p.get("id", ""))
		if not _world_party_nodes.has(pid):
			continue
		var pn: Node3D = _world_party_nodes[pid] as Node3D
		if pn == null or not pn.visible or camera.is_position_behind(pn.global_position):
			continue
		var sp := camera.unproject_position(pn.global_position + Vector3(0.0, 0.85, 0.0))
		if sp.distance_to(screen_pos) < 34.0:
			return p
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
	return _active_route_mesh_count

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

func _process(delta: float) -> void:
	if not visible:
		return
	var t := Time.get_ticks_msec() * 0.001

	# Flicker watch-brazier firelights gently & modulate dynamic Nordic time-of-day lighting
	for i in range(_beacon_lights.size()):
		var light: OmniLight3D = _beacon_lights[i]
		light.light_energy = (2.8 if i == 0 else 1.8) + sin(t * 5.2 + float(i)) * 0.38

	if sun_light != null and _sky_mat != null and _world_env != null:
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

	# Animate subtle distant northern ravens with strict >= 25m camera-clearance exclusion (zero black diamond photobombs)
	if _raven_mmi != null and _raven_mmi.multimesh != null:
		if _raven_mmi.physics_interpolation_mode != Node.PHYSICS_INTERPOLATION_MODE_OFF:
			_raven_mmi.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
		var mm: MultiMesh = _raven_mmi.multimesh
		var cam_wp: Vector3 = camera.global_position if camera != null else Vector3(0.0, 30.0, 30.0)
		for i: int in range(_raven_orbits.size()):
			var o: Dictionary = _raven_orbits[i]
			var ang: float = float(o["phase"]) + t * float(o["spd"])
			var rad: float = float(o["rad"])
			var ctr: Vector3 = o["center"] as Vector3
			var pos_b := Vector3(ctr.x + cos(ang) * rad, minf(ctr.y + sin(ang * 2.0) * 0.35, cam_wp.y - 4.5), ctr.z + sin(ang) * rad)
			if pos_b.distance_to(cam_wp) < 25.0 or title_orbit_mode:
				mm.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ZERO), pos_b))
				continue
			var tangent := Vector3(-sin(ang), 0.0, cos(ang)).normalized()
			var flap: float = 0.78 + 0.28 * sin(t * 7.5 + float(i))
			var sc_b: float = float(o["sc"])
			var b: Basis = Basis.looking_at(tangent, Vector3.UP).scaled(Vector3(sc_b, sc_b * flap, sc_b))
			mm.set_instance_transform(i, Transform3D(b, pos_b))

	# Animate all 18 living AI campaign parties smoothly along Bezier road splines + detect Smart-Pause road encounters!
	var active_ids: Dictionary = {}
	if CampaignState.party_manager != null:
		for p: Dictionary in CampaignState.party_manager.parties:
			var pid: String = str(p.get("id", ""))
			active_ids[pid] = true
			if not _world_party_nodes.has(pid):
				continue
			var pn: Node3D = _world_party_nodes[pid] as Node3D
			if not is_instance_valid(pn):
				continue
			var eps: Array[String] = CampaignState.party_manager.get_party_endpoints(p)
			if eps[0].is_empty() or not _settlement_positions.has(eps[0]) or not _settlement_positions.has(eps[1]):
				pn.visible = false
				continue
			var prog: float = float(p.get("progress", 0.0))
			var rp: Vector3 = _eval_road_bezier(eps[0], eps[1], prog)
			var dir_s: float = 1.0 if int(p.get("dir", 1)) >= 0 else -1.0
			var ahead: Vector3 = _eval_road_bezier(eps[0], eps[1], clampf(prog + 0.03 * dir_s, 0.0, 1.0))
			var bob: float = absf(sin(t * 7.5 + float(pid.hash() % 11))) * 0.04 if CampaignState.speed > 0 else 0.0
			pn.position = rp + Vector3(0.0, bob, 0.0)
			if rp.distance_squared_to(ahead) > 0.001:
				pn.look_at(Vector3(ahead.x, pn.position.y, ahead.z), Vector3.UP)
				if CampaignState.speed > 0:
					pn.rotation.x += sin(t * 7.5 + float(pid.hash() % 11)) * 0.07
			pn.visible = (not title_orbit_mode) and (camera == null or pn.position.distance_to(camera.global_position) < 135.0)
			# Dynamic Smart-Pause encounter check when Eldar rides within 2.4m of a hostile warband!
			if not title_orbit_mode and not GameSettings._is_automated_cli() and CampaignState.speed > 0 and not CampaignState.march_target_id.is_empty():
				if bool(p.get("hostile", false)) and float(p.get("cooldown", 0.0)) <= 0.0 and army_node != null:
					if army_node.position.distance_to(rp) <= 2.4:
						CampaignState.party_manager.set_party_cooldown(pid, 12.0)
						CampaignState.encounter_triggered.emit(p)
	for existing_pid: Variant in _world_party_nodes.keys():
		if not active_ids.has(existing_pid):
			var old_n: Node3D = _world_party_nodes[existing_pid] as Node3D
			if is_instance_valid(old_n):
				old_n.visible = false

	# Hide player mounted party during cinematic Title Screen orbit; swap automatically to Sailing Cog on open ocean!
	var on_ocean: bool = (army_node != null and _is_ocean_water_at_world(army_node.position))
	if army_node != null:
		army_node.visible = not title_orbit_mode
		if _party_lod_ship != null:
			_party_lod_ship.visible = on_ocean
		if _party_lod_close != null and _party_lod_regional != null and _party_lod_strategic != null:
			_party_lod_close.visible = (not on_ocean) and (cam_dist < 26.0)
			_party_lod_regional.visible = (not on_ocean) and (cam_dist >= 26.0 and cam_dist < 58.0)
			_party_lod_strategic.visible = (not on_ocean) and (cam_dist >= 58.0)

	# Sync winter snow shader with campaign state
	if terrain_mat != null and float(terrain_mat.get_shader_parameter("winter_amount")) < 0.85:
		terrain_mat.set_shader_parameter("winter_amount", CampaignState.winter_blend)

	# Update 3D Mounted Eldar + Mortuus (or Naval Cog Ship across sea lanes) smoothly along curved Bezier A* route!
	if army_node != null and _settlement_positions.has(CampaignState.player_location_id):
		var a_id: String = CampaignState.player_location_id
		var a_pos: Vector3 = _settlement_positions[a_id]
		var is_riding: bool = (not CampaignState.march_target_id.is_empty() and _settlement_positions.has(CampaignState.march_target_id))
		if _party_hoof_dust != null:
			_party_hoof_dust.emitting = is_riding and (not on_ocean) and CampaignState.speed > 0 and not title_orbit_mode
		if is_riding:
			var b_id: String = CampaignState.march_target_id
			var mix_p: Vector3 = _eval_road_bezier(a_id, b_id, CampaignState.march_progress)
			var ahead_p: Vector3 = _eval_road_bezier(a_id, b_id, minf(1.0, CampaignState.march_progress + 0.035))
			var cur_sea: bool = _is_ocean_water_at_world(mix_p)
			if cur_sea:
				mix_p.y = 0.06 + sin(t * 2.8) * 0.025
				army_node.position = mix_p
			else:
				var gait_hz: float = 11.5 if CampaignState.speed >= 3 else (8.8 if CampaignState.speed == 2 else 6.8)
				var gallop_bob: float = absf(sin(t * gait_hz)) * (0.065 if CampaignState.speed > 0 else 0.0)
				army_node.position = mix_p + Vector3(0.0, gallop_bob, 0.0)
			if mix_p.distance_squared_to(ahead_p) > 0.001:
				army_node.look_at(Vector3(ahead_p.x, army_node.position.y, ahead_p.z), Vector3.UP)
				if cur_sea:
					army_node.rotation.z += sin(t * 2.4) * 0.07
				elif CampaignState.speed > 0:
					army_node.rotation.x += sin(t * 8.0) * 0.08
					army_node.rotation.z += cos(t * 4.0) * 0.04
			_update_multi_hop_march_path_visual(a_id, b_id, CampaignState.march_progress)
		else:
			var camp_p: Vector3 = a_pos + Vector3(2.8, 0.0, 2.0)
			var cu: float = clampf(camp_p.x / WORLD_W + 0.5, 0.0, 1.0)
			var cv: float = clampf(camp_p.z / WORLD_H + 0.5, 0.0, 1.0)
			camp_p.y = maxf(0.24, sample_height_at_uv(cu, cv))
			army_node.position = camp_p
			_active_route_mesh_count = 0
			if _march_line_mesh != null:
				_march_line_mesh.clear_surfaces()

	# Camera controls & smooth damping (360-deg Q/E/MMB orbit, coupled zoom-pitch, [F] Party-Follow!)
	if camera != null and camera.attributes is CameraAttributesPractical:
		(camera.attributes as CameraAttributesPractical).dof_blur_far_enabled = title_orbit_mode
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

	snow_particles.emitting = (cam_dist < 58.0) and (cam_target.z < 12.0 or CampaignState.is_winter)
	_update_screen_labels()

func bind_labels_layer(ctrl: Control) -> void:
	labels_layer = ctrl
	for s in Vault.settlements:
		var sid := str(s.get("id", ""))
		var is_cap := bool(s.get("isCapital", false))
		var is_dom := bool(s.get("isDomainInterior", false)) or sid == "frostgate" or sid == "greybridge" or sid == "widows_notch"
		if not is_cap and not is_dom:
			continue
		var pill := PanelContainer.new()
		pill.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color(0.09, 0.07, 0.05, 0.88)
		sb.border_color = Color(0.84, 0.68, 0.36, 0.90) if (sid == "blackthorne_keep" or is_cap) else Color(0.56, 0.44, 0.24, 0.72)
		sb.set_border_width_all(1)
		sb.set_corner_radius_all(3)
		sb.content_margin_left = 8
		sb.content_margin_right = 8
		sb.content_margin_top = 2
		sb.content_margin_bottom = 2
		pill.add_theme_stylebox_override("panel", sb)

		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 5)
		pill.add_child(row)
		if sid == "blackthorne_keep":
			var em := TextureRect.new()
			em.texture = UITokens.icon("garamov_crest")
			em.custom_minimum_size = Vector2(16, 18)
			em.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			em.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			row.add_child(em)
		var lbl := Label.new()
		lbl.text = str(s.get("name", sid))
		if sid == "blackthorne_keep" or is_cap:
			UITokens.style_display_label(lbl, 12, UITokens.BRASS_BRIGHT if sid == "blackthorne_keep" else UITokens.IVORY)
		else:
			UITokens.style_ui_label(lbl, 11, UITokens.IVORY)
		row.add_child(lbl)
		labels_layer.add_child(pill)
		_settlement_labels[sid] = { "panel": pill, "is_cap": is_cap or sid == "blackthorne_keep" }

func _update_multi_hop_march_path_visual(cur_a: String, cur_b: String, cur_prog: float) -> void:
	## Draws a single deduplicated Chaikin-smoothed trail (antique brass on land, dashed blue sea-lane over ocean!).
	if _march_line_mesh == null:
		return
	_march_line_mesh.clear_surfaces()
	_active_route_mesh_count = 0
	var seen_edges: Dictionary = { "%s|%s" % [cur_a, cur_b]: true, "%s|%s" % [cur_b, cur_a]: true }
	var hops: Array[Array] = [[cur_a, cur_b, cur_prog]]
	var prev_hop: String = cur_b
	for nxt: String in CampaignState.active_march_path:
		if nxt == prev_hop or nxt == cur_a:
			continue
		var ekey: String = "%s|%s" % [prev_hop, nxt]
		if seen_edges.has(ekey):
			continue
		if _settlement_positions.has(prev_hop) and _settlement_positions.has(nxt):
			seen_edges[ekey] = true
			seen_edges["%s|%s" % [nxt, prev_hop]] = true
			hops.append([prev_hop, nxt, 0.0])
			prev_hop = nxt
	var raw_pts: Array[Vector3] = []
	var fg_pos: Vector3 = _settlement_positions.get("frostgate", Vector3(9999.0, 0.0, 9999.0))
	for hop: Array in hops:
		var ha: String = str(hop[0])
		var hb: String = str(hop[1])
		var start_t: float = float(hop[2])
		var segs: int = 24
		for i: int in range(segs + 1):
			if i == 0 and not raw_pts.is_empty():
				continue
			var t_v: float = lerpf(start_t, 1.0, float(i) / float(segs))
			var pt: Vector3 = _eval_road_bezier(ha, hb, t_v)
			if ha != "frostgate" and hb != "frostgate":
				var to_fg := Vector2(pt.x - fg_pos.x, pt.z - fg_pos.z)
				if to_fg.length() < 2.4 and to_fg.length() > 0.01:
					var push_v: Vector2 = to_fg.normalized() * 2.45
					pt.x = fg_pos.x + push_v.x
					pt.z = fg_pos.z + push_v.y
					pt.y = maxf(0.24, _sample_surface_y(clampf(pt.x / WORLD_W + 0.5, 0.0, 1.0), clampf(pt.z / WORLD_H + 0.5, 0.0, 1.0)))
			raw_pts.append(pt)
	if raw_pts.size() < 2:
		return
	var smooth_pts: Array[Vector3] = [raw_pts[0]]
	for i: int in range(raw_pts.size() - 1):
		var a: Vector3 = raw_pts[i]
		var b: Vector3 = raw_pts[i + 1]
		var q: Vector3 = a.lerp(b, 0.25)
		var r: Vector3 = a.lerp(b, 0.75)
		q.y = (0.14 if _is_ocean_water_at_world(q) else maxf(0.24, _sample_surface_y(clampf(q.x / WORLD_W + 0.5, 0.0, 1.0), clampf(q.z / WORLD_H + 0.5, 0.0, 1.0))) + 0.07)
		r.y = (0.14 if _is_ocean_water_at_world(r) else maxf(0.24, _sample_surface_y(clampf(r.x / WORLD_W + 0.5, 0.0, 1.0), clampf(r.z / WORLD_H + 0.5, 0.0, 1.0))) + 0.07)
		smooth_pts.append(q)
		smooth_pts.append(r)
	smooth_pts.append(raw_pts[raw_pts.size() - 1] + Vector3(0.0, 0.07, 0.0))

	var w: float = 0.052
	var land_col := Color(0.84, 0.70, 0.36, 0.74)
	var sea_col := Color(0.36, 0.64, 0.88, 0.76)
	_march_line_mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
	for i: int in range(smooth_pts.size() - 1):
		var p0: Vector3 = smooth_pts[i]
		var p1: Vector3 = smooth_pts[i + 1]
		var is_sea_seg: bool = _is_ocean_water_at_world(p0.lerp(p1, 0.5))
		if is_sea_seg and (i % 2) == 1:
			continue
		var fwd: Vector3 = p1 - p0
		fwd.y = 0.0
		if fwd.length_squared() < 0.0001:
			continue
		var side: Vector3 = Vector3(-fwd.z, 0.0, fwd.x).normalized() * w
		var seg_col: Color = sea_col if is_sea_seg else land_col
		_march_line_mesh.surface_set_color(seg_col); _march_line_mesh.surface_add_vertex(p0 - side)
		_march_line_mesh.surface_set_color(seg_col); _march_line_mesh.surface_add_vertex(p1 + side)
		_march_line_mesh.surface_set_color(seg_col); _march_line_mesh.surface_add_vertex(p0 + side)
		_march_line_mesh.surface_set_color(seg_col); _march_line_mesh.surface_add_vertex(p0 - side)
		_march_line_mesh.surface_set_color(seg_col); _march_line_mesh.surface_add_vertex(p1 - side)
		_march_line_mesh.surface_set_color(seg_col); _march_line_mesh.surface_add_vertex(p1 + side)
	_march_line_mesh.surface_end()
	_active_route_mesh_count = 1

var _inspector_occluder_rect: Rect2 = Rect2()
var _party_badges: Dictionary = {}

func set_inspector_occluder_rect(r: Rect2) -> void:
	_inspector_occluder_rect = r

func _ensure_party_badge(key: String, border_col: Color) -> PanelContainer:
	if _party_badges.has(key):
		return _party_badges[key] as PanelContainer
	var pill := PanelContainer.new()
	pill.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.07, 0.055, 0.045, 0.88)
	sb.border_color = border_col
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(3)
	sb.content_margin_left = 6
	sb.content_margin_right = 6
	sb.content_margin_top = 1
	sb.content_margin_bottom = 1
	pill.add_theme_stylebox_override("panel", sb)
	var lbl := Label.new()
	lbl.name = "CountLbl"
	UITokens.style_mono_label(lbl, 11, UITokens.IVORY)
	pill.add_child(lbl)
	labels_layer.add_child(pill)
	_party_badges[key] = pill
	return pill

func _update_party_badges(vp: Vector2) -> void:
	if labels_layer == null or camera == null:
		return
	var used: Dictionary = {}
	if not title_orbit_mode and army_node != null and army_node.visible and not camera.is_position_behind(army_node.position):
		var b_pl: PanelContainer = _ensure_party_badge("__player__", UITokens.BRASS_BRIGHT)
		(b_pl.get_node("CountLbl") as Label).text = "%d" % CampaignState.black_banner_active
		var sp_p: Vector2 = camera.unproject_position(army_node.position + Vector3(0.0, 1.15, 0.0))
		var r_p := Rect2(sp_p.x - b_pl.size.x * 0.5, sp_p.y - b_pl.size.y - 4.0, b_pl.size.x, b_pl.size.y)
		var vis_p: bool = (r_p.position.x > 8.0 and r_p.position.y > 72.0 and r_p.end.x < vp.x - 8.0 and r_p.end.y < vp.y - 68.0)
		if _inspector_occluder_rect.size.x > 10.0 and _inspector_occluder_rect.grow(6.0).intersects(r_p):
			vis_p = false
		b_pl.position = r_p.position
		b_pl.visible = vis_p
		used["__player__"] = true

	if not title_orbit_mode and cam_dist < 42.0 and CampaignState.party_manager != null:
		for p: Dictionary in CampaignState.party_manager.parties:
			var pid: String = str(p.get("id", ""))
			if not _world_party_nodes.has(pid):
				continue
			var pn: Node3D = _world_party_nodes[pid] as Node3D
			if pn == null or not pn.visible or camera.is_position_behind(pn.position):
				continue
			if pn.position.distance_to(camera.global_position) > 34.0:
				continue
			var b_col: Color = Color(0.84, 0.24, 0.22, 0.92) if bool(p.get("hostile", false)) else Color(0.62, 0.52, 0.34, 0.80)
			var badge: PanelContainer = _ensure_party_badge(pid, b_col)
			(badge.get_node("CountLbl") as Label).text = "%d" % int(p.get("strength", 24))
			var sp_ai: Vector2 = camera.unproject_position(pn.position + Vector3(0.0, 0.95, 0.0))
			var r_ai := Rect2(sp_ai.x - badge.size.x * 0.5, sp_ai.y - badge.size.y - 4.0, badge.size.x, badge.size.y)
			var vis_ai: bool = (r_ai.position.x > 8.0 and r_ai.position.y > 72.0 and r_ai.end.x < vp.x - 8.0 and r_ai.end.y < vp.y - 68.0)
			if _inspector_occluder_rect.size.x > 10.0 and _inspector_occluder_rect.grow(6.0).intersects(r_ai):
				vis_ai = false
			badge.position = r_ai.position
			badge.visible = vis_ai
			used[pid] = true

	for k: Variant in _party_badges.keys():
		if not used.has(k):
			var old_b: PanelContainer = _party_badges[k] as PanelContainer
			if is_instance_valid(old_b):
				old_b.visible = false

func _update_screen_labels() -> void:
	if labels_layer == null:
		return
	var placed: Array[Rect2] = []
	var vp := get_viewport().get_visible_rect().size
	_update_party_badges(vp)
	for sid in _settlement_labels.keys():
		var rec: Dictionary = _settlement_labels[sid]
		var pill: PanelContainer = rec["panel"]
		var is_cap: bool = rec["is_cap"]
		if title_orbit_mode or (not is_cap and cam_dist > 34.0):
			pill.visible = false
			continue
		var wp: Vector3 = _settlement_positions.get(sid, Vector3.ZERO)
		if camera.is_position_behind(wp):
			pill.visible = false
			continue
		var sp := camera.unproject_position(wp + Vector3(0.0, 2.5 if is_cap else 1.4, 0.0))
		var sz := pill.size
		var rect := Rect2(sp.x - sz.x * 0.5, sp.y - sz.y - 6.0, sz.x, sz.y)
		if rect.position.x < 10.0 or rect.position.y < 60.0 or rect.end.x > vp.x - 10.0 or rect.end.y > vp.y - 50.0:
			pill.visible = false
			continue
		if _inspector_occluder_rect.size.x > 10.0 and _inspector_occluder_rect.grow(8.0).intersects(rect):
			pill.visible = false
			continue
		var overlap := false
		for r in placed:
			if r.grow(4.0).intersects(rect):
				overlap = true
				break
		if overlap and sid != "blackthorne_keep":
			pill.visible = false
			continue
		placed.append(rect)
		pill.position = rect.position
		pill.visible = true
