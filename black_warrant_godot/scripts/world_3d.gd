extends Node3D
## World3D — True Vulkan Forward+ 3D Grand Strategy Continent, Instanced Pine Forests,
## Blender 5.3 8K Fortresses, Dynamic Snow & CK3/Manor-Lords Tilted Orbit Camera.

signal settlement_clicked(settlement_id: String)
signal settlement_right_clicked(settlement_id: String)

const WORLD_W: float = 320.0
const WORLD_H: float = 160.0
const HEIGHT_SCALE: float = 20.0
const MESH_X: int = 256
const MESH_Z: int = 128

var height_img: Image
var polity_img: Image
var river_img: Image
var terrain_mat: ShaderMaterial
var ocean_mat: ShaderMaterial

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
var _settlement_positions: Dictionary = {}
var _settlement_labels: Dictionary = {}
var _loaded_glb_scenes: Dictionary = {}
var _beacon_lights: Array = []

func _ready() -> void:
	_setup_environment_and_sun()
	_load_world_maps()
	_build_terrain_and_ocean()
	_preload_blender_models()
	_build_settlements_3d()
	_build_instanced_forests()
	_build_player_army()
	_setup_camera_and_snow()
	focus_settlement("blackthorne_keep", true)

func _setup_environment_and_sun() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color(0.11, 0.16, 0.25)
	sky_mat.sky_horizon_color = Color(0.36, 0.41, 0.48)
	sky_mat.ground_bottom_color = Color(0.05, 0.06, 0.08)
	sky_mat.ground_horizon_color = Color(0.22, 0.24, 0.28)
	sky_mat.sun_angle_max = 18.0
	sky.sky_material = sky_mat
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.55
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.08
	env.glow_enabled = true
	env.glow_intensity = 0.35
	env.glow_bloom = 0.12
	env.fog_enabled = true
	env.fog_light_color = Color(0.30, 0.36, 0.44)
	env.fog_density = 0.0028
	env.fog_aerial_perspective = 0.45

	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)

	sun_light = DirectionalLight3D.new()
	sun_light.light_color = Color(1.0, 0.91, 0.78)
	sun_light.light_energy = 1.65
	sun_light.shadow_enabled = true
	sun_light.shadow_bias = 0.04
	sun_light.directional_shadow_max_distance = 220.0
	sun_light.rotation_degrees = Vector3(-44.0, -45.0, 0.0) # Classic NW-315° relief sunlight
	add_child(sun_light)

func _load_world_maps() -> void:
	height_img = Image.load_from_file(ProjectSettings.globalize_path("res://world/heightmap.png"))
	polity_img = Image.load_from_file(ProjectSettings.globalize_path("res://world/polity_map.png"))
	river_img = Image.load_from_file(ProjectSettings.globalize_path("res://world/river_map.png"))

func sample_height_at_uv(u: float, v: float) -> float:
	if height_img == null:
		return 0.0
	var px := clampi(int(u * float(height_img.get_width() - 1)), 0, height_img.get_width() - 1)
	var py := clampi(int(v * float(height_img.get_height() - 1)), 0, height_img.get_height() - 1)
	var c := height_img.get_pixel(px, py)
	var h := (c.r * 255.0 * 256.0 + c.g * 255.0) / 65535.0
	return (h - 0.25) * HEIGHT_SCALE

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
	terrain_mat.set_shader_parameter("height_scale", HEIGHT_SCALE)
	terrain_mat.set_shader_parameter("political_blend", 0.22)
	terrain_mat.set_shader_parameter("parchment_blend", 0.0)
	terrain_mat.set_shader_parameter("winter_amount", 0.30)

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
		var res_p := "res://assets_3d/%s.glb" % mid
		if ResourceLoader.exists(res_p):
			var packed = load(res_p)
			if packed is PackedScene:
				_loaded_glb_scenes[mid] = packed

func _instantiate_glb(mid: String, target_scale: float) -> Node3D:
	if not _loaded_glb_scenes.has(mid):
		return null
	var inst: Node3D = _loaded_glb_scenes[mid].instantiate()
	inst.scale = Vector3.ONE * target_scale
	return inst

func _make_stylized_keep(pol_color: Color, is_capital: bool) -> Node3D:
	var root := Node3D.new()
	var stone_mat := StandardMaterial3D.new()
	stone_mat.albedo_color = Color(0.24, 0.23, 0.22).lerp(pol_color, 0.16)
	stone_mat.roughness = 0.86

	var roof_mat := StandardMaterial3D.new()
	roof_mat.albedo_color = Color(0.15, 0.18, 0.23)
	roof_mat.roughness = 0.72

	var h_main := 1.45 if is_capital else 0.78
	var w_main := 1.15 if is_capital else 0.62

	var keep := MeshInstance3D.new()
	var km := BoxMesh.new()
	km.size = Vector3(w_main, h_main, w_main)
	keep.mesh = km
	keep.material_override = stone_mat
	keep.position.y = h_main * 0.5
	root.add_child(keep)

	if is_capital:
		for offset in [Vector3(-0.7, 0.55, -0.7), Vector3(0.7, 0.55, -0.7), Vector3(-0.7, 0.55, 0.7), Vector3(0.7, 0.55, 0.7)]:
			var tower := MeshInstance3D.new()
			var tm := CylinderMesh.new()
			tm.top_radius = 0.24
			tm.bottom_radius = 0.28
			tm.height = 1.15
			tm.radial_segments = 8
			tower.mesh = tm
			tower.material_override = stone_mat
			tower.position = offset
			root.add_child(tower)

			var spire := MeshInstance3D.new()
			var sm := CylinderMesh.new()
			sm.top_radius = 0.02
			sm.bottom_radius = 0.30
			sm.height = 0.55
			sm.radial_segments = 8
			spire.mesh = sm
			spire.material_override = roof_mat
			spire.position = offset + Vector3(0.0, 0.82, 0.0)
			root.add_child(spire)

	# Heraldic Banner Pole
	var flag := MeshInstance3D.new()
	var fm := BoxMesh.new()
	fm.size = Vector3(0.55 if is_capital else 0.32, 0.32 if is_capital else 0.2, 0.04)
	flag.mesh = fm
	var fmat := StandardMaterial3D.new()
	fmat.albedo_color = pol_color
	fmat.emission_enabled = true
	fmat.emission = pol_color * 0.22
	flag.material_override = fmat
	flag.position = Vector3(0.28, h_main + 0.55, 0.0)
	root.add_child(flag)

	return root

func _build_settlements_3d() -> void:
	var holder := Node3D.new()
	holder.name = "Settlements3D"
	add_child(holder)

	for s in Vault.settlements:
		var sid := str(s.get("id", ""))
		var u := float(s.get("nx", 0.5))
		var v := float(s.get("ny", 0.5))
		var pos := uv_to_world(u, v)
		_settlement_positions[sid] = pos

		var node := Node3D.new()
		node.name = "Seat_" + sid
		node.position = pos
		holder.add_child(node)

		var is_cap := bool(s.get("isCapital", false))
		var pol_col := Vault.get_polity_color(str(s.get("polityId", "")))
		var custom_glb: Node3D = null

		if sid == "blackthorne_keep":
			custom_glb = _instantiate_glb("blackthorne-keep", 0.24)
			var brazier := _instantiate_glb("watch-brazier-heather", 0.16)
			if brazier:
				brazier.position = Vector3(1.5, 0.0, 1.3)
				node.add_child(brazier)
			var fire := OmniLight3D.new()
			fire.light_color = Color(1.0, 0.62, 0.26)
			fire.light_energy = 5.5
			fire.omni_range = 14.0
			fire.position = Vector3(0.0, 2.6, 0.8)
			node.add_child(fire)
			_beacon_lights.append(fire)
		elif sid == "frostgate":
			custom_glb = _instantiate_glb("frostgate-redoubt", 0.15)
			var fire2 := OmniLight3D.new()
			fire2.light_color = Color(1.0, 0.58, 0.24)
			fire2.light_energy = 3.2
			fire2.omni_range = 9.0
			fire2.position = Vector3(0.0, 1.8, 0.6)
			node.add_child(fire2)
			_beacon_lights.append(fire2)
		elif sid == "greybridge":
			custom_glb = _instantiate_glb("greybridge-crossing", 0.14)
		elif sid == "widows_notch":
			custom_glb = _instantiate_glb("widows-notch", 0.14)
		elif is_cap:
			custom_glb = _make_stylized_keep(pol_col, true)
			var glow := OmniLight3D.new()
			glow.light_color = Color(1.0, 0.78, 0.46)
			glow.light_energy = 2.4
			glow.omni_range = 8.0
			glow.position = Vector3(0.0, 2.0, 0.0)
			node.add_child(glow)
		else:
			custom_glb = _make_stylized_keep(pol_col, false)

		if custom_glb != null:
			node.add_child(custom_glb)

func _build_instanced_forests() -> void:
	# Single GPU draw-call MultiMeshInstance3D of 9,500 dark northern pine trees
	var pine_mesh := ArrayMesh.new()
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)

	# 2-tier stylized low-poly pine crown (clean silhouette, ultra-fast on GPU)
	var tiers := [
		[0.14, 0.34, 0.55, Color(0.08, 0.14, 0.09)],
		[0.40, 0.24, 0.92, Color(0.11, 0.19, 0.13)]
	]
	for t in tiers:
		var y_base: float = t[0]
		var rad: float = t[1]
		var y_top: float = t[2]
		var col: Color = t[3]
		var segs := 5
		for i in range(segs):
			var a0 := float(i) * TAU / float(segs)
			var a1 := float(i + 1) * TAU / float(segs)
			var p0 := Vector3(cos(a0) * rad, y_base, sin(a0) * rad)
			var p1 := Vector3(cos(a1) * rad, y_base, sin(a1) * rad)
			var pt := Vector3(0.0, y_top, 0.0)
			var n := (p1 - p0).cross(pt - p0).normalized()
			st.set_color(col)
			st.set_normal(n)
			st.add_vertex(p0)
			st.set_normal(n)
			st.add_vertex(p1)
			st.set_normal(n)
			st.add_vertex(pt)
	st.commit(pine_mesh)

	var mat := StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo = true
	mat.roughness = 0.92
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED

	var rng := RandomNumberGenerator.new()
	rng.seed = 8420914
	var transforms: Array[Transform3D] = []
	var max_trees := 9500
	var attempts := 0

	while transforms.size() < max_trees and attempts < 45000:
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
		if elev_land < 0.04 or elev_land > 0.46 or hm.b < 0.42:
			continue
		var rv := river_img.get_pixel(px, py)
		if rv.r > 0.18:
			continue
		var pos := uv_to_world(u, v)
		# Keep immediate Blackthorne Keep plaza clear
		if _settlement_positions.has("blackthorne_keep") and pos.distance_to(_settlement_positions["blackthorne_keep"]) < 4.8:
			continue
		var sc := rng.randf_range(0.75, 1.45)
		var rot := rng.randf_range(0.0, TAU)
		var xf := Transform3D(Basis(Vector3.UP, rot).scaled(Vector3.ONE * sc), pos)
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
	mmi.material_override = mat
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	add_child(mmi)

func _build_player_army() -> void:
	army_node = Node3D.new()
	army_node.name = "BlackBannerArmy3D"

	var armor_mat := StandardMaterial3D.new()
	armor_mat.albedo_color = Color(0.11, 0.12, 0.14)
	armor_mat.metallic = 0.72
	armor_mat.roughness = 0.35

	var gold_mat := StandardMaterial3D.new()
	gold_mat.albedo_color = Color(0.84, 0.68, 0.34)
	gold_mat.metallic = 0.85
	gold_mat.roughness = 0.28

	# Vanguard shieldwall cluster + tall Black Banner standard
	for dx in [-0.4, 0.0, 0.4]:
		for dz in [-0.3, 0.3]:
			var fig := MeshInstance3D.new()
			var cm := CapsuleMesh.new()
			cm.radius = 0.14
			cm.height = 0.65
			fig.mesh = cm
			fig.material_override = armor_mat
			fig.position = Vector3(dx, 0.35, dz)
			army_node.add_child(fig)

	var pole := MeshInstance3D.new()
	var pm := CylinderMesh.new()
	pm.top_radius = 0.03
	pm.bottom_radius = 0.03
	pm.height = 2.4
	pole.mesh = pm
	pole.material_override = gold_mat
	pole.position = Vector3(0.0, 1.2, 0.0)
	army_node.add_child(pole)

	var banner := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(0.95, 0.62, 0.04)
	banner.mesh = bm
	var bmat := StandardMaterial3D.new()
	bmat.albedo_color = Color(0.08, 0.08, 0.10)
	bmat.emission_enabled = true
	bmat.emission = Color(0.75, 0.58, 0.24) * 0.22
	banner.material_override = bmat
	banner.position = Vector3(0.48, 2.05, 0.0)
	army_node.add_child(banner)

	add_child(army_node)

func _setup_camera_and_snow() -> void:
	camera_rig = Node3D.new()
	camera_rig.name = "CameraRig"
	add_child(camera_rig)

	camera = Camera3D.new()
	camera.fov = 44.0
	camera.near = 0.2
	camera.far = 520.0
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
	pmat.scale_min = 0.06
	pmat.scale_max = 0.13
	snow_particles.process_material = pmat

	var flake := QuadMesh.new()
	flake.size = Vector2(0.14, 0.14)
	var fmat := StandardMaterial3D.new()
	fmat.albedo_color = Color(0.92, 0.95, 1.0, 0.72)
	fmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	fmat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	fmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	flake.material = fmat
	snow_particles.draw_pass_1 = flake
	camera_rig.add_child(snow_particles)
	snow_particles.position = Vector3(0.0, 14.0, 0.0)

func focus_settlement(settlement_id: String, instant: bool = false) -> void:
	if not _settlement_positions.has(settlement_id):
		return
	var p: Vector3 = _settlement_positions[settlement_id]
	target_cam_pos = p
	target_cam_dist = 15.0 if title_orbit_mode else 24.0
	if instant:
		cam_target = target_cam_pos
		cam_dist = target_cam_dist

func set_lens(mode: String) -> void:
	if terrain_mat == null or ocean_mat == null:
		return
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
	if event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP and event.pressed:
			target_cam_dist = clampf(target_cam_dist * 0.86, 9.0, 155.0)
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN and event.pressed:
			target_cam_dist = clampf(target_cam_dist * 1.15, 9.0, 155.0)
		elif event.button_index == MOUSE_BUTTON_MIDDLE:
			_dragging_rot = event.pressed
		elif event.button_index == MOUSE_BUTTON_LEFT:
			if event.pressed:
				var hit := _pick_nearest_settlement(event.position)
				if not hit.is_empty():
					settlement_clicked.emit(hit)
				else:
					_dragging_pan = true
			else:
				_dragging_pan = false
		elif event.button_index == MOUSE_BUTTON_RIGHT and event.pressed:
			var hit_r := _pick_nearest_settlement(event.position)
			if not hit_r.is_empty():
				settlement_right_clicked.emit(hit_r)
	elif event is InputEventMouseMotion:
		if _dragging_pan:
			var pan_scale := cam_dist * 0.0018
			var right := camera.global_transform.basis.x
			var fwd := Vector3(-right.z, 0.0, right.x).normalized()
			target_cam_pos -= right * event.relative.x * pan_scale
			target_cam_pos -= fwd * event.relative.y * pan_scale
		elif _dragging_rot:
			target_cam_yaw -= event.relative.x * 0.005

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

func _process(delta: float) -> void:
	if not visible:
		return
	var t := Time.get_ticks_msec() * 0.001

	# Flicker watch-brazier firelights gently
	for i in range(_beacon_lights.size()):
		var light: OmniLight3D = _beacon_lights[i]
		light.light_energy = (5.4 if i == 0 else 3.1) + sin(t * 5.2 + float(i)) * 0.65

	# Sync winter snow shader with campaign state
	if terrain_mat != null and float(terrain_mat.get_shader_parameter("winter_amount")) < 0.85:
		terrain_mat.set_shader_parameter("winter_amount", CampaignState.winter_blend)

	# Update 3D Black Banner army position
	if army_node != null and _settlement_positions.has(CampaignState.player_location_id):
		var a_pos: Vector3 = _settlement_positions[CampaignState.player_location_id]
		if not CampaignState.march_target_id.is_empty() and _settlement_positions.has(CampaignState.march_target_id):
			var b_pos: Vector3 = _settlement_positions[CampaignState.march_target_id]
			var mix_p := a_pos.lerp(b_pos, CampaignState.march_progress)
			var u := clampf(mix_p.x / WORLD_W + 0.5, 0.0, 1.0)
			var v := clampf(mix_p.z / WORLD_H + 0.5, 0.0, 1.0)
			mix_p.y = maxf(0.25, sample_height_at_uv(u, v))
			army_node.position = mix_p
			army_node.look_at(Vector3(b_pos.x, mix_p.y, b_pos.z), Vector3.UP)
		else:
			army_node.position = a_pos + Vector3(2.2, 0.0, 1.8)

	# Camera controls & smooth damping
	if title_orbit_mode:
		target_cam_yaw += delta * 0.11
		target_cam_dist = 13.5
		cam_pitch = -0.36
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
			target_cam_yaw += delta * 1.1
		if Input.is_key_pressed(KEY_E):
			target_cam_yaw -= delta * 1.1
		if move.length() > 0.01:
			move = move.normalized().rotated(Vector3.UP, cam_yaw)
			target_cam_pos += move * cam_dist * 0.85 * delta

		target_cam_pos.x = clampf(target_cam_pos.x, -WORLD_W * 0.48, WORLD_W * 0.48)
		target_cam_pos.z = clampf(target_cam_pos.z, -WORLD_H * 0.48, WORLD_H * 0.48)
		var zoom_t := clampf((cam_dist - 9.0) / 120.0, 0.0, 1.0)
		cam_pitch = lerpf(-0.46, -1.16, zoom_t)

	var damp := 1.0 - exp(-delta * 7.5)
	cam_target = cam_target.lerp(target_cam_pos, damp)
	cam_dist = lerpf(cam_dist, target_cam_dist, damp)
	cam_yaw = lerpf(cam_yaw, target_cam_yaw, damp)

	camera_rig.position = cam_target
	var offset := Vector3(0.0, sin(-cam_pitch) * cam_dist, cos(-cam_pitch) * cam_dist).rotated(Vector3.UP, cam_yaw)
	camera.position = offset
	camera.look_at(cam_target + Vector3(0.0, 1.2, 0.0), Vector3.UP)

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

		var lbl := Label.new()
		lbl.text = str(s.get("name", sid))
		lbl.add_theme_font_size_override("font_size", 13 if (sid == "blackthorne_keep" or is_cap) else 11)
		lbl.add_theme_color_override("font_color", Color(0.96, 0.88, 0.68) if sid == "blackthorne_keep" else Color(0.92, 0.89, 0.81))
		pill.add_child(lbl)
		labels_layer.add_child(pill)
		_settlement_labels[sid] = { "panel": pill, "is_cap": is_cap or sid == "blackthorne_keep" }

func _update_screen_labels() -> void:
	if labels_layer == null:
		return
	var placed: Array[Rect2] = []
	var vp := get_viewport().get_visible_rect().size
	for sid in _settlement_labels.keys():
		var rec: Dictionary = _settlement_labels[sid]
		var pill: PanelContainer = rec["panel"]
		var is_cap: bool = rec["is_cap"]
		if title_orbit_mode or (not is_cap and cam_dist > 54.0):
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
