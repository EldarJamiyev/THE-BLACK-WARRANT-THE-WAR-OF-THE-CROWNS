extends Node3D
## Keep3D — Walkable 3D Blackthorne Keep Great Hall (Native Godot 4.8 Vulkan Forward+, AgX Filmic Grading).
## Procedural sculpted masonry & fluted Gothic columns (zero BoxMesh/CylinderMesh/SphereMesh primitives),
## static ReflectionProbe cubemap, 4x4 animated fire flipbooks + embers + noise-modulated firelight,
## 2048px heraldic parchment War Table with 3D brass faction pins/wax seals + camera dive,
## paired conversational court micro-routines, living quadruped Vargan, and cinematic over-the-shoulder parley framing.

const _WeatherDirectorScript := preload("res://src/visuals/weather_season_director.gd")
const _LivingCourtScript := preload("res://src/keep/keep_living_court.gd")

var eldar: EldarController
var active: bool = false
var living_court: Node = null

var _keep_env: Environment = null
var _hearth_light: OmniLight3D = null
var _brazier_lights: Array[OmniLight3D] = []
var _candle_lights: Array[OmniLight3D] = []
var _window_spots: Array[SpotLight3D] = []
var _window_shaft_mats: Array[StandardMaterial3D] = []
var _court_npcs: Array[CourtNPC] = []
var _vargan_node: Node3D = null
var _vargan_solid: StaticBody3D = null
var _vargan_interact: KeepInteractable = null
var _fire_flipbook_tex: ImageTexture = null
var _fire_flipbook_mat: ShaderMaterial = null
var _ember_soft_tex: GradientTexture2D = null
var _contact_shadow_tex: GradientTexture2D = null
var _decor_batches: Dictionary = {}
var _dawn_fill: DirectionalLight3D = null
var _keep_probes: Array[ReflectionProbe] = []
var _keep_particles: Array[GPUParticles3D] = []
var _brazier_positions: Array[Vector3] = [
	Vector3(-5.8, 0.0, -7.2),
	Vector3(5.8, 0.0, -7.2),
	Vector3(-5.8, 0.0, 5.2),
	Vector3(5.8, 0.0, 5.2),
]

func _ready() -> void:
	visible = false
	_keep_env = _build_keep_environment()
	living_court = _LivingCourtScript.new()
	living_court.name = "KeepLivingCourt"
	add_child(living_court)
	living_court.call("setup_camera", self, _keep_env)

	_build_great_hall()
	_spawn_eldar_and_court()

	if eldar != null and eldar.camera != null:
		eldar.camera.environment = _keep_env
		eldar.mouse_capture_changed.connect(_on_eldar_mouse_capture_changed)
	if not Events.parley_requested.is_connected(_on_parley_requested):
		Events.parley_requested.connect(_on_parley_requested)

	living_court.call(
		"bind_lighting",
		_keep_env,
		_dawn_fill,
		_window_spots,
		_window_shaft_mats,
		_hearth_light,
		_brazier_lights,
		_candle_lights,
		_keep_probes
	)
	living_court.call("configure_court_routines", _court_npcs, _brazier_positions)
	living_court.call("bind_vargan", _vargan_node, _vargan_solid, _vargan_interact, Vector3(-3.95, 0.0, -4.45))

	_collect_keep_particles(self)
	_set_keep_particles_emitting(false)
	_set_keep_collision_enabled(false)

func _build_keep_environment() -> Environment:
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.060, 0.072, 0.094)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.24, 0.27, 0.32)
	env.ambient_light_energy = 0.72
	_WeatherDirectorScript.configure_agx_environment(env, true)
	# Default Medium-tier fast post-FX (ssao/ssil/glow/vol_fog enabled only on High/Ultra via apply_graphics_profile!)
	env.ssao_enabled = false
	env.ssil_enabled = false
	env.glow_enabled = false
	env.volumetric_fog_enabled = false
	env.volumetric_fog_density = 0.0065
	env.volumetric_fog_albedo = Color(0.68, 0.74, 0.84)
	env.volumetric_fog_emission = Color(0.020, 0.016, 0.012)
	env.volumetric_fog_anisotropy = 0.50
	env.volumetric_fog_length = 38.0
	return env

func _on_parley_requested(character_id: String) -> void:
	if active and living_court != null and eldar != null:
		living_court.call("frame_parley_npc", character_id, eldar)

func _on_eldar_mouse_capture_changed(captured: bool) -> void:
	if active and captured and living_court != null and eldar != null:
		living_court.call("end_parley_framing", eldar)

func _collect_keep_particles(n: Node) -> void:
	if n is GPUParticles3D:
		_keep_particles.append(n as GPUParticles3D)
	for c: Node in n.get_children():
		_collect_keep_particles(c)

func _set_keep_particles_emitting(on: bool) -> void:
	for gp: GPUParticles3D in _keep_particles:
		if is_instance_valid(gp):
			gp.emitting = on

func apply_graphics_profile(prof: Dictionary) -> void:
	var tier: int = int(prof.get("tier", 2))
	var shadow_tier: int = int(prof.get("shadow_tier", 1))
	var p_ratio: float = clampf(float(prof.get("particle_ratio", 0.65)), 0.25, 1.0)
	if _hearth_light != null:
		_hearth_light.shadow_enabled = false
	if _dawn_fill != null:
		_dawn_fill.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
		_dawn_fill.directional_shadow_max_distance = 24.0 if tier <= 2 else 36.0
	for s_idx: int in range(_window_spots.size()):
		var wsp: SpotLight3D = _window_spots[s_idx]
		if is_instance_valid(wsp):
			wsp.visible = (tier >= 3) or (s_idx == 1)
	if _keep_env != null:
		_keep_env.ssao_enabled = (tier >= 3) and bool(prof.get("ssao", false))
		_keep_env.ssil_enabled = (tier >= 4) and bool(prof.get("ssil", false))
		_keep_env.glow_enabled = (tier >= 3)
		_keep_env.volumetric_fog_enabled = (tier >= 3) and bool(prof.get("vol_fog", false))
	for pr: ReflectionProbe in _keep_probes:
		if is_instance_valid(pr):
			pr.enable_shadows = (shadow_tier >= 3)
	for gp: GPUParticles3D in _keep_particles:
		if is_instance_valid(gp):
			gp.amount_ratio = p_ratio

func _build_great_hall() -> void:
	var stone_mat: StandardMaterial3D = Vault.make_pbr_material("castle_stone", Color(0.56, 0.57, 0.60), Vector3(0.28, 0.28, 0.28), true, 0.88, 0.02, 1.10)
	var pillar_mat: StandardMaterial3D = Vault.make_pbr_material("granite_cliff", Color(0.54, 0.56, 0.60), Vector3(0.36, 0.36, 0.36), true, 0.84, 0.02, 1.05)
	var floor_mat: Material = _make_keep_floor_material()
	var oak_mat: StandardMaterial3D = Vault.make_pbr_material("dark_oak", Color(0.40, 0.30, 0.22), Vector3(0.65, 0.65, 0.65), true, 0.74, 0.02, 0.95)
	var dark_iron_mat: StandardMaterial3D = Vault.make_pbr_material("forged_steel", Color(0.18, 0.19, 0.21), Vector3(1.2, 1.2, 1.2), true, 0.40, 0.76, 0.90)

	var brass_mat := StandardMaterial3D.new()
	brass_mat.albedo_color = Color(0.74, 0.58, 0.26)
	brass_mat.metallic = 0.82
	brass_mat.roughness = 0.34

	var crimson_mat: StandardMaterial3D = Vault.make_pbr_material("wool_fabric", Color(0.38, 0.09, 0.10), Vector3(2.2, 2.2, 2.2), true, 0.90, 0.02, 0.90)

	# Solid slate flagstone floor + outer Gothic basalt walls + vaulted stone ceiling (procedural ArrayMesh masonry)
	_add_static_masonry("HallFloor", Vector3(0.0, -0.25, 0.0), Vector3(24.0, 0.5, 32.0), floor_mat)
	_add_static_masonry("NorthWall", Vector3(0.0, 5.5, -15.5), Vector3(24.0, 11.0, 1.0), stone_mat)
	_add_static_masonry("SouthWall", Vector3(0.0, 5.5, 15.5), Vector3(24.0, 11.0, 1.0), stone_mat)
	_add_static_masonry("WestWall", Vector3(-11.5, 5.5, 0.0), Vector3(1.0, 11.0, 32.0), stone_mat)
	_add_static_masonry("EastWall", Vector3(11.5, 5.5, 0.0), Vector3(1.0, 11.0, 32.0), stone_mat)
	_add_static_masonry("VaultCeiling", Vector3(0.0, 10.8, 0.0), Vector3(25.0, 0.6, 33.0), stone_mat)

	# Woven Crimson-and-Gold Royal Carpet Runner (procedural beveled ArrayMesh, zero primitive BoxMesh!)
	var carpet_mat := ShaderMaterial.new()
	carpet_mat.shader = load("res://shaders/royal_carpet.gdshader") as Shader
	carpet_mat.set_shader_parameter("runner_size", Vector2(5.4, 22.8))
	var wnrm: Texture2D = Vault.load_pbr_tex("wool_fabric", "normal")
	var wrgh: Texture2D = Vault.load_pbr_tex("wool_fabric", "roughness")
	if wnrm != null and wrgh != null:
		carpet_mat.set_shader_parameter("fabric_normal", wnrm)
		carpet_mat.set_shader_parameter("fabric_rough", wrgh)
		carpet_mat.set_shader_parameter("use_fabric_maps", true)
	var carpet_mi := MeshInstance3D.new()
	carpet_mi.name = "RoyalCarpetRunner3D"
	carpet_mi.mesh = _build_procedural_slab_mesh(Vector3(5.4, 0.028, 22.8))
	carpet_mi.material_override = carpet_mat
	carpet_mi.position = Vector3(0.0, 0.014, -1.5)
	carpet_mi.gi_mode = GeometryInstance3D.GI_MODE_STATIC
	add_child(carpet_mi)

	# 8 Sculpted Fluted Gothic Basalt Columns (procedural octagonal fluted ArrayMesh, zero CylinderMesh!)
	var shared_column_mesh: ArrayMesh = _build_sculpted_gothic_column_mesh(0.68, 0.61, 10.0)
	for z_p: float in [-10.0, -3.5, 3.5, 10.0]:
		for x_p: float in [-7.2, 7.2]:
			var col_body := StaticBody3D.new()
			col_body.collision_layer = 1
			col_body.position = Vector3(x_p, 5.0, z_p)
			var cshape := CollisionShape3D.new()
			var cbox := BoxShape3D.new()
			cbox.size = Vector3(1.78, 10.0, 1.78)
			cshape.shape = cbox
			col_body.add_child(cshape)
			var shaft := MeshInstance3D.new()
			shaft.mesh = shared_column_mesh
			shaft.material_override = pillar_mat
			shaft.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			shaft.gi_mode = GeometryInstance3D.GI_MODE_STATIC
			col_body.add_child(shaft)
			add_child(col_body)

			_add_decor_slab(Vector3(x_p, 0.35, z_p), Vector3(1.65, 0.70, 1.65), pillar_mat)
			_add_decor_slab(Vector3(x_p, 9.4, z_p), Vector3(1.75, 0.65, 1.75), pillar_mat)

			var side_in: float = 0.78 if x_p < 0.0 else -0.78
			_add_decor_slab(Vector3(x_p + side_in, 7.65, z_p), Vector3(0.12, 0.10, 1.48), brass_mat)
			_add_decor_slab(Vector3(x_p + side_in, 5.75, z_p), Vector3(0.06, 3.7, 1.26), crimson_mat)
			_add_decor_slab(Vector3(x_p + side_in, 3.88, z_p), Vector3(0.07, 0.10, 1.28), brass_mat)
			_add_decor_slab(Vector3(x_p + side_in * 1.04, 5.95, z_p), Vector3(0.05, 0.95, 0.62), brass_mat)

			var torch_x: float = x_p + side_in * 0.94
			var wtorch: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/wall_torch.glb")
			if wtorch != null:
				wtorch.position = Vector3(torch_x, 3.18, z_p + 0.48)
				wtorch.rotation_degrees.y = 90.0 if x_p < 0.0 else -90.0
				_set_shadows_recursive(wtorch, false)
				add_child(wtorch)
			if absf(z_p) < 5.0:
				add_child(_make_fire_flipbook_assembly(Vector3(torch_x + (0.14 if x_p < 0.0 else -0.14), 3.62, z_p + 0.48), 0.50, 6, false))

		for arch_seg: int in range(7):
			var frac: float = float(arch_seg) / 6.0
			var ax: float = lerpf(-7.2, 7.2, frac)
			var arch_h: float = 8.4 + sin(frac * PI) * 2.1
			var tilt: float = cos(frac * PI) * 0.42
			_add_decor_slab_xform(Transform3D(Basis(Vector3.FORWARD, -tilt), Vector3(ax, arch_h, z_p)), Vector3(2.6, 0.52, 0.62), pillar_mat)

	_build_gothic_dawn_windows(pillar_mat)

	for cz: float in [-6.8, 1.8]:
		_build_iron_chandelier(Vector3(0.0, 10.6, cz), dark_iron_mat, brass_mat)

	_build_sculpted_war_table(oak_mat, brass_mat, crimson_mat, stone_mat)

	var chair_body := StaticBody3D.new()
	chair_body.name = "ThroneChairSolidBody"
	chair_body.collision_layer = 1
	chair_body.position = Vector3(0.0, 1.25, -4.45)
	var chair_col := CollisionShape3D.new()
	var chair_box := BoxShape3D.new()
	chair_box.size = Vector3(1.48, 2.50, 1.48)
	chair_col.shape = chair_box
	chair_body.add_child(chair_col)
	add_child(chair_body)
	var throne_inst: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/throne_chair.glb")
	if throne_inst != null:
		throne_inst.name = "SovereignThroneChair3D"
		throne_inst.position = Vector3(0.0, 0.0, -4.45)
		throne_inst.scale = Vector3.ONE * 0.90
		_set_shadows_recursive(throne_inst, false)
		add_child(throne_inst)
	_add_contact_shadow(Vector3(0.0, 0.015, -4.45), Vector2(2.10, 1.75), 0.62)

	var crest_sh: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/parade_shield_crest.glb")
	if crest_sh != null:
		crest_sh.name = "SovereignHearthShieldCrest3D"
		crest_sh.position = Vector3(0.0, 4.75, -13.95)
		_set_shadows_recursive(crest_sh, false)
		add_child(crest_sh)

	for ws_spec: Array in [
		[Vector3(-4.5, 4.1, -14.75), Vector3(0.0, 0.0, 0.0)],
		[Vector3(4.5, 4.1, -14.75), Vector3(0.0, 0.0, 0.0)],
		[Vector3(9.45, 3.6, -2.5), Vector3(0.0, -90.0, 0.0)],
		[Vector3(9.45, 3.6, 2.5), Vector3(0.0, -90.0, 0.0)]
	]:
		var wsh: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/wall_shield_medieval.glb")
		if wsh != null:
			wsh.position = ws_spec[0] as Vector3
			wsh.rotation_degrees = ws_spec[1] as Vector3
			_set_shadows_recursive(wsh, false)
			add_child(wsh)

	_build_roaring_hearth(stone_mat, pillar_mat, brass_mat, crimson_mat, oak_mat)

	# Sculpted Medieval Watch Braziers with compact animated 4x4 fire flipbook + north rising embers
	for b_idx: int in range(_brazier_positions.size()):
		var sp: Vector3 = _brazier_positions[b_idx]
		var brazier: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/watch-brazier-heather.glb")
		if brazier != null:
			brazier.position = sp
			brazier.scale = Vector3.ONE * 0.85
			_set_shadows_recursive(brazier, false)
			add_child(brazier)
		_add_contact_shadow(sp, Vector2(1.25, 1.25), 0.55)
		add_child(_make_fire_flipbook_assembly(sp + Vector3(0.0, 1.08, 0.0), 0.72, 8, b_idx < 2))

	# Balanced non-shadow warm bounce fills lighting East colonnade (Hadrik & Aldwin) AND West/foreground colonnade (Seraphine/Archive)!
	for bl_spec: Array in [
		[Vector3(7.5, 3.2, 2.0), Color(1.0, 0.80, 0.54), 1.48, 15.0],
		[Vector3(-4.6, 2.8, 5.2), Color(0.95, 0.86, 0.74), 1.65, 13.5]
	]:
		var bl := OmniLight3D.new()
		bl.light_color = bl_spec[1] as Color
		bl.light_energy = float(bl_spec[2])
		bl.omni_range = float(bl_spec[3])
		bl.shadow_enabled = false
		bl.position = bl_spec[0] as Vector3
		add_child(bl)
		_brazier_lights.append(bl)

	# Hall Benches, Iron-Bound Chests & Supply Props
	for bench_spec: Array in [
		[Vector3(-8.4, 0.0, -7.2), 90.0],
		[Vector3(8.4, 0.0, -7.2), -90.0],
		[Vector3(-8.4, 0.0, 5.6), 90.0],
		[Vector3(8.4, 0.0, 5.6), -90.0]
	]:
		var bn: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/hall_bench.glb")
		if bn != null:
			bn.position = bench_spec[0] as Vector3
			bn.rotation_degrees.y = float(bench_spec[1])
			_set_shadows_recursive(bn, false)
			add_child(bn)
	for chest_spec: Array in [
		[Vector3(-7.6, 0.0, -11.4), 18.0],
		[Vector3(7.6, 0.0, -11.4), -22.0]
	]:
		var ch_n: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/hall_chest.glb")
		if ch_n != null:
			ch_n.position = chest_spec[0] as Vector3
			ch_n.rotation_degrees.y = float(chest_spec[1])
			_set_shadows_recursive(ch_n, false)
			add_child(ch_n)
	for side_prop: Array in [
		["res://assets/models/props/prop_barrel/prop_barrel.gltf", Vector3(-8.8, 0.0, 8.2), 1.15, 25.0],
		["res://assets/models/props/prop_barrel/prop_barrel.gltf", Vector3(-8.0, 0.0, 8.8), 1.05, 80.0],
		["res://assets/models/props/prop_crate/prop_crate.gltf", Vector3(8.5, 0.0, 8.4), 1.18, -18.0]
	]:
		var sp_inst: Node3D = _load_glb_grounded(str(side_prop[0]), float(side_prop[2]), 0.0)
		if sp_inst != null:
			sp_inst.position = side_prop[1] as Vector3
			sp_inst.rotation_degrees.y = float(side_prop[3])
			_set_shadows_recursive(sp_inst, false)
			add_child(sp_inst)

	_build_armory_rack(oak_mat, brass_mat, dark_iron_mat)
	_build_archive_lectern(oak_mat, brass_mat)
	_build_vargan_companion(crimson_mat)
	_build_hall_dust_motes()

	# Single orthogonal shadow-casting Nordic Dawn directional fill (< 260 draw calls!)
	var dawn_fill := DirectionalLight3D.new()
	dawn_fill.light_color = Color(0.76, 0.84, 0.96)
	dawn_fill.light_energy = 0.64
	dawn_fill.shadow_enabled = true
	dawn_fill.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	dawn_fill.directional_shadow_max_distance = 36.0
	dawn_fill.shadow_bias = 0.03
	dawn_fill.shadow_normal_bias = 1.5
	dawn_fill.shadow_blur = 2.0
	dawn_fill.rotation_degrees = Vector3(-34.0, -68.0, 0.0)
	add_child(dawn_fill)
	_dawn_fill = dawn_fill
	_flush_decor_batches()

	# Single static UPDATE_ONCE interior ReflectionProbe covering the Great Hall (zero overlapping probe fragment cost!)
	_keep_probes.clear()
	var probe := ReflectionProbe.new()
	probe.name = "KeepReflectionProbeHall"
	probe.update_mode = ReflectionProbe.UPDATE_ONCE
	probe.interior = true
	probe.box_projection = true
	probe.position = Vector3(0.0, 5.2, 0.0)
	probe.size = Vector3(24.0, 11.2, 32.0)
	probe.ambient_mode = ReflectionProbe.AMBIENT_COLOR
	probe.ambient_color = Color(0.28, 0.27, 0.29)
	probe.ambient_color_energy = 0.98
	probe.intensity = 1.15
	add_child(probe)
	_keep_probes.append(probe)

	# Great Hall Acoustic Reverb Zone
	var rev_area := Area3D.new()
	rev_area.audio_bus_override = true
	rev_area.audio_bus_name = &"KeepReverb"
	var rcol := CollisionShape3D.new()
	var rbox := BoxShape3D.new()
	rbox.size = Vector3(24.0, 11.0, 32.0)
	rcol.shape = rbox
	rcol.position = Vector3(0.0, 5.2, 0.0)
	rev_area.add_child(rcol)
	add_child(rev_area)

func _build_gothic_dawn_windows(frame_mat: Material) -> void:
	var glass_mat := StandardMaterial3D.new()
	glass_mat.albedo_color = Color(0.48, 0.62, 0.80)
	glass_mat.emission_enabled = true
	glass_mat.emission = Color(0.46, 0.60, 0.78) * 0.78
	glass_mat.roughness = 0.24
	var lead_mat := StandardMaterial3D.new()
	lead_mat.albedo_color = Color(0.14, 0.14, 0.16)
	lead_mat.metallic = 0.65
	lead_mat.roughness = 0.45

	var b_w: int = 32
	var b_h: int = 64
	var bimg: Image = Image.create(b_w, b_h, false, Image.FORMAT_RGBA8)
	for by: int in range(b_h):
		var vy: float = float(by) / float(b_h - 1)
		var v_fade: float = smoothstep(0.0, 0.22, vy) * smoothstep(1.0, 0.28, vy)
		for bx: int in range(b_w):
			var ux: float = absf((float(bx) / float(b_w - 1)) - 0.5) * 2.0
			var h_fade: float = pow(clampf(1.0 - ux, 0.0, 1.0), 2.2)
			var alpha: float = v_fade * h_fade * 0.068
			bimg.set_pixel(bx, by, Color(1.0, 1.0, 1.0, alpha))
	var btex := ImageTexture.create_from_image(bimg)

	for wz: float in [-6.8, 0.0, 6.8]:
		_add_decor_slab(Vector3(-10.92, 5.0, wz), Vector3(0.12, 5.2, 2.0), glass_mat)
		_add_decor_slab(Vector3(-10.76, 5.0, wz - 1.12), Vector3(0.38, 5.5, 0.28), frame_mat)
		_add_decor_slab(Vector3(-10.76, 5.0, wz + 1.12), Vector3(0.38, 5.5, 0.28), frame_mat)
		_add_decor_slab(Vector3(-10.76, 7.68, wz), Vector3(0.38, 0.36, 2.52), frame_mat)
		_add_decor_slab(Vector3(-10.82, 5.0, wz), Vector3(0.16, 5.3, 0.14), frame_mat)
		_add_decor_slab(Vector3(-10.82, 5.0, wz - 0.52), Vector3(0.10, 5.2, 0.06), lead_mat)
		_add_decor_slab(Vector3(-10.82, 5.0, wz + 0.52), Vector3(0.10, 5.2, 0.06), lead_mat)
		for my: float in [3.1, 4.1, 5.1, 6.1, 7.0]:
			_add_decor_slab(Vector3(-10.82, my, wz), Vector3(0.12, 0.09, 2.08), frame_mat if (my == 4.1 or my == 6.1) else lead_mat)
		_add_decor_slab(Vector3(-10.80, 2.35, wz), Vector3(0.36, 0.30, 2.52), frame_mat)

		var spot := SpotLight3D.new()
		spot.light_color = Color(0.62, 0.78, 1.0)
		spot.light_energy = 3.6
		spot.light_volumetric_fog_energy = 2.4
		spot.spot_range = 19.0
		spot.spot_angle = 36.0
		spot.spot_attenuation = 0.85
		spot.position = Vector3(-10.2, 6.2, wz)
		spot.look_at_from_position(Vector3(-10.2, 6.2, wz), Vector3(-1.8, 0.0, wz), Vector3.UP)
		add_child(spot)
		_window_spots.append(spot)

		var shaft := MeshInstance3D.new()
		var sm_q := QuadMesh.new()
		sm_q.size = Vector2(2.6, 8.2)
		shaft.mesh = sm_q
		var bmat := StandardMaterial3D.new()
		bmat.albedo_texture = btex
		bmat.albedo_color = Color(0.64, 0.80, 0.98, 0.90)
		bmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		bmat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
		bmat.cull_mode = BaseMaterial3D.CULL_DISABLED
		bmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		bmat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
		shaft.material_override = bmat
		shaft.position = Vector3(-7.4, 3.2, wz)
		shaft.rotation_degrees = Vector3(0.0, 0.0, 42.0)
		shaft.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(shaft)
		_window_shaft_mats.append(bmat)

func _build_iron_chandelier(pos: Vector3, _iron_mat: Material, _brass_mat: Material) -> void:
	var ch: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/iron_chandelier.glb")
	if ch != null:
		ch.name = "MedievalChandelier3D"
		ch.position = pos
		_set_shadows_recursive(ch, false)
		add_child(ch)
	var cl := OmniLight3D.new()
	cl.light_color = Color(1.0, 0.74, 0.38)
	cl.light_energy = 1.72
	cl.omni_range = 15.0
	cl.shadow_enabled = false
	cl.position = pos + Vector3(0.0, -3.05, 0.0)
	add_child(cl)
	_candle_lights.append(cl)

func _build_sculpted_war_table(_oak_mat: Material, brass_mat: Material, _crimson_mat: Material, _stone_mat: Material) -> void:
	var tz: float = -2.2
	var wt_body := StaticBody3D.new()
	wt_body.name = "WarTableSolidBody"
	wt_body.collision_layer = 1
	wt_body.position = Vector3(0.0, 0.54, tz)
	var wt_col := CollisionShape3D.new()
	var wt_box := BoxShape3D.new()
	wt_box.size = Vector3(4.8, 1.08, 2.7)
	wt_col.shape = wt_box
	wt_body.add_child(wt_col)
	add_child(wt_body)

	var tbl: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/war_table.glb")
	if tbl != null:
		tbl.name = "MedievalWarTable3D"
		tbl.position = Vector3(0.0, 0.0, tz)
		tbl.scale = Vector3(1.0, 0.58, 1.15)
		_set_shadows_recursive(tbl, false)
		add_child(tbl)
	for lx: float in [-1.75, 1.75]:
		_add_contact_shadow(Vector3(lx, 0.022, tz), Vector2(1.25, 2.65), 0.52)

	# Crisp 2048px Heraldic Parchment Realm Map atop procedural parchment ArrayMesh (zero BoxMesh!)
	var map_slab := MeshInstance3D.new()
	map_slab.name = "WarTableParchmentMap3D"
	map_slab.mesh = _build_procedural_slab_mesh(Vector3(3.18, 0.024, 1.74))
	map_slab.material_override = _make_war_table_parchment_material()
	map_slab.position = Vector3(0.0, 1.095, tz)
	map_slab.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(map_slab)

	# Sculpted 3D Brass Faction Pins & Embossed Crimson Wax Seals merged into 2 ArrayMesh draw calls
	_build_war_table_pins_and_seals(tz, brass_mat)

	for gpos: Vector3 in [Vector3(-1.45, 1.08, tz + 0.65), Vector3(1.48, 1.08, tz - 0.55), Vector3(1.32, 1.08, tz + 0.72)]:
		var gob: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/goblet.glb")
		if gob != null:
			gob.position = gpos
			_set_shadows_recursive(gob, false)
			add_child(gob)

	for c_spec: Array in [
		[Vector3(-1.35, 0.0, tz + 1.75), 180.0],
		[Vector3(1.35, 0.0, tz + 1.75), 180.0],
		[Vector3(-2.75, 0.0, tz), 90.0],
		[Vector3(2.75, 0.0, tz), -90.0]
	]:
		var hc: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/hall_chair.glb")
		if hc != null:
			hc.position = c_spec[0] as Vector3
			hc.rotation_degrees.y = float(c_spec[1])
			_set_shadows_recursive(hc, false)
			add_child(hc)

	# Brass Candleholders with tiny 2-particle flipbook flames (zero static orange SphereMesh balls, minimal overdraw!)
	for cpos: Vector3 in [Vector3(-1.95, 1.08, tz + 0.85), Vector3(1.92, 1.08, tz - 0.82), Vector3(-1.92, 1.08, tz - 0.82)]:
		var candle_prop: Node3D = _load_glb_grounded("res://assets_3d/props/brass_candle_lod.glb", 1.12, 0.004)
		if candle_prop != null:
			candle_prop.position = cpos
			_set_shadows_recursive(candle_prop, false)
			add_child(candle_prop)
		add_child(_make_fire_flipbook_assembly(cpos + Vector3(0.0, 0.36, 0.0), 0.13, 2, false))

	# Interactive [E] Command Map trigger with smooth camera dive transition into World3D!
	var wt_interact := _make_interact_prop("WarTableInteract", Vector3(0.0, 1.1, tz), Vector3(5.0, 1.8, 3.2), "Command Map — Survey Seven Empires 3D Atlas", func(_p: Node) -> void:
		if living_court != null and eldar != null:
			living_court.call("begin_war_table_dive", eldar, Vector3(0.0, 0.0, tz))
		else:
			Events.keep_mode_requested.emit(false)
	)
	add_child(wt_interact)

func _make_war_table_parchment_material() -> Material:
	var sh: Shader = load("res://shaders/war_table_parchment.gdshader") as Shader
	var overlay_tex: ImageTexture = _generate_war_table_parchment_overlay_2048()
	if sh == null:
		var fallback := StandardMaterial3D.new()
		fallback.albedo_texture = overlay_tex
		fallback.roughness = 0.86
		return fallback
	var sm := ShaderMaterial.new()
	sm.shader = sh
	sm.set_shader_parameter("parchment_overlay", overlay_tex)
	var h_abs: String = ProjectSettings.globalize_path("res://world/heightmap.png")
	var p_abs: String = ProjectSettings.globalize_path("res://world/polity_map.png")
	var r_abs: String = ProjectSettings.globalize_path("res://world/river_map.png")
	if FileAccess.file_exists(h_abs) and FileAccess.file_exists(p_abs) and FileAccess.file_exists(r_abs):
		var h_img: Image = Image.load_from_file(h_abs)
		var p_img: Image = Image.load_from_file(p_abs)
		var r_img: Image = Image.load_from_file(r_abs)
		if h_img != null and p_img != null and r_img != null:
			sm.set_shader_parameter("heightmap_tex", ImageTexture.create_from_image(h_img))
			sm.set_shader_parameter("polity_tex", ImageTexture.create_from_image(p_img))
			sm.set_shader_parameter("river_tex", ImageTexture.create_from_image(r_img))
			sm.set_shader_parameter("use_world_maps", true)
	return sm

func _generate_war_table_parchment_overlay_2048() -> ImageTexture:
	# Crisp 2048x1024 heraldic cartography overlay (compass rose, Garamov Domain borders, scroll tick marks — <15ms!)
	var w: int = 2048
	var h: int = 1024
	var img: Image = Image.create(w, h, false, Image.FORMAT_RGBA8)
	img.fill(Color(0.0, 0.0, 0.0, 0.0))

	var ink := Color(0.15, 0.10, 0.06, 0.88)
	var gold := Color(0.76, 0.58, 0.24, 0.94)
	var crimson := Color(0.54, 0.11, 0.10, 0.92)

	# Illuminated degree-scale border ticks along all four cartographic edges
	for ix: int in range(112, w - 112, 32):
		var tick_col: Color = gold if ((ix / 32) % 2 == 0) else ink
		img.fill_rect(Rect2i(ix, 66, 16, 10), tick_col)
		img.fill_rect(Rect2i(ix, h - 76, 16, 10), tick_col)
	for iy: int in range(76, h - 76, 32):
		var tick_col2: Color = gold if ((iy / 32) % 2 == 0) else ink
		img.fill_rect(Rect2i(102, iy, 10, 16), tick_col2)
		img.fill_rect(Rect2i(w - 112, iy, 10, 16), tick_col2)

	# Corner heraldic rosettes
	for corner: Vector2i in [Vector2i(150, 118), Vector2i(w - 150, 118), Vector2i(150, h - 118), Vector2i(w - 150, h - 118)]:
		_stamp_disc(img, corner.x, corner.y, 26, gold)
		_stamp_disc(img, corner.x, corner.y, 18, crimson)
		_stamp_disc(img, corner.x, corner.y, 9, gold)

	# Illuminated 8-point Compass Rose in lower-left sea corner
	var cx: int = 330
	var cy: int = 790
	_stamp_ring(img, cx, cy, 86, 5, ink)
	_stamp_ring(img, cx, cy, 74, 4, gold)
	for k: int in range(8):
		var ang: float = float(k) * (TAU / 8.0)
		var r_len: float = 112.0 if (k % 2 == 0) else 76.0
		var col_p: Color = crimson if k == 6 else (gold if (k % 2 == 0) else ink)
		_draw_thick_line(img, cx, cy, cx + int(cos(ang) * r_len), cy + int(sin(ang) * r_len), 5 if (k % 2 == 0) else 3, col_p)
	_stamp_disc(img, cx, cy, 14, gold)
	_stamp_disc(img, cx, cy, 6, ink)

	# Strategic faction stronghold ink medallions (Blackthorne Keep, Valenhold, Aurevannis, Ironmark, Frostveil)
	for seat: Array in [
		[920, 290, crimson],
		[1110, 480, gold],
		[1490, 620, crimson],
		[690, 560, ink],
		[1260, 260, ink]
	]:
		var sx: int = int(seat[0])
		var sy: int = int(seat[1])
		_stamp_ring(img, sx, sy, 22, 3, ink)
		_stamp_disc(img, sx, sy, 10, seat[2] as Color)

	return ImageTexture.create_from_image(img)

func _stamp_disc(img: Image, cx: int, cy: int, rad: int, col: Color) -> void:
	var r2: int = rad * rad
	for dy: int in range(-rad, rad + 1):
		var py: int = cy + dy
		if py < 0 or py >= img.get_height():
			continue
		for dx: int in range(-rad, rad + 1):
			if dx * dx + dy * dy <= r2:
				var px: int = cx + dx
				if px >= 0 and px < img.get_width():
					img.set_pixel(px, py, col)

func _stamp_ring(img: Image, cx: int, cy: int, rad: int, thick: int, col: Color) -> void:
	var r_out2: int = rad * rad
	var r_in: int = maxi(0, rad - thick)
	var r_in2: int = r_in * r_in
	for dy: int in range(-rad, rad + 1):
		var py: int = cy + dy
		if py < 0 or py >= img.get_height():
			continue
		for dx: int in range(-rad, rad + 1):
			var d2: int = dx * dx + dy * dy
			if d2 <= r_out2 and d2 >= r_in2:
				var px: int = cx + dx
				if px >= 0 and px < img.get_width():
					img.set_pixel(px, py, col)

func _draw_thick_line(img: Image, x0: int, y0: int, x1: int, y1: int, width: int, col: Color) -> void:
	var steps: int = maxi(1, maxi(abs(x1 - x0), abs(y1 - y0)))
	var half_w: int = maxi(1, width / 2)
	for s: int in range(steps + 1):
		var f: float = float(s) / float(steps)
		var px: int = int(roundf(lerpf(float(x0), float(x1), f)))
		var py: int = int(roundf(lerpf(float(y0), float(y1), f)))
		img.fill_rect(Rect2i(px - half_w, py - half_w, half_w * 2, half_w * 2), col)

func _build_war_table_pins_and_seals(tz: float, brass_mat: Material) -> void:
	# Lathe-turned 3D brass faction pins (tapered needle + ringed crown finial) merged into 1 ArrayMesh
	var pin_st := SurfaceTool.new()
	pin_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var pin_pts: Array[Vector3] = [
		Vector3(-0.78, 1.108, tz - 0.34), # Blackthorne Keep
		Vector3(0.08, 1.108, tz - 0.04),  # Valenhold
		Vector3(0.86, 1.108, tz + 0.16),  # Aurevannis
		Vector3(-0.34, 1.108, tz + 0.36), # Ironmark
		Vector3(0.42, 1.108, tz - 0.44),  # Frostveil
		Vector3(-0.96, 1.108, tz + 0.18), # Greybridge
	]
	for p: Vector3 in pin_pts:
		_append_lathe_profile_to_st(pin_st, p, [
			Vector2(0.008, 0.0), Vector2(0.011, 0.065), Vector2(0.026, 0.082),
			Vector2(0.032, 0.115), Vector2(0.018, 0.145), Vector2(0.004, 0.162)
		], 10)
	pin_st.generate_normals()
	var pin_mi := MeshInstance3D.new()
	pin_mi.name = "WarTableBrassPins3D"
	pin_mi.mesh = pin_st.commit()
	pin_mi.material_override = brass_mat
	pin_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(pin_mi)

	# Embossed Crimson Wax Seals anchoring the map parchment corners (1 ArrayMesh)
	var wax_mat := StandardMaterial3D.new()
	wax_mat.albedo_color = Color(0.46, 0.065, 0.055)
	wax_mat.roughness = 0.36
	wax_mat.metallic = 0.04
	var seal_st := SurfaceTool.new()
	seal_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for sp: Vector3 in [
		Vector3(-1.38, 1.108, tz - 0.68),
		Vector3(1.38, 1.108, tz - 0.68),
		Vector3(-1.38, 1.108, tz + 0.68),
		Vector3(1.38, 1.108, tz + 0.68),
	]:
		_append_lathe_profile_to_st(seal_st, sp, [
			Vector2(0.068, 0.0), Vector2(0.064, 0.014), Vector2(0.048, 0.011),
			Vector2(0.042, 0.016), Vector2(0.004, 0.015)
		], 12)
	seal_st.generate_normals()
	var seal_mi := MeshInstance3D.new()
	seal_mi.name = "WarTableWaxSeals3D"
	seal_mi.mesh = seal_st.commit()
	seal_mi.material_override = wax_mat
	seal_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(seal_mi)

func _clean_hearth_static_fire_surfaces(node: Node) -> void:
	# Strip baked blocky orange/peach 'flames'/'flames2'/'particle' slabs inside hearth_fireplace.glb
	# and darken 'burning_logs' into charred timber with subtle ember crevices so real animated flames shine cleanly!
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		if mi.mesh != null:
			for s_i: int in range(mi.mesh.get_surface_count()):
				var smat: Material = mi.get_active_material(s_i)
				if smat == null:
					continue
				var mn: String = smat.resource_name.to_lower()
				if mn == "flames" or mn == "flames2" or mn == "particle":
					var hide_m := StandardMaterial3D.new()
					hide_m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
					hide_m.albedo_color = Color(0.0, 0.0, 0.0, 0.0)
					hide_m.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
					mi.set_surface_override_material(s_i, hide_m)
				elif mn == "burning_logs" and smat is BaseMaterial3D:
					var charred: BaseMaterial3D = smat.duplicate() as BaseMaterial3D
					charred.albedo_color = Color(0.14, 0.09, 0.07)
					charred.emission_enabled = true
					charred.emission = Color(0.32, 0.07, 0.015)
					charred.emission_energy_multiplier = 0.65
					charred.roughness = 0.92
					mi.set_surface_override_material(s_i, charred)
	for c: Node in node.get_children():
		_clean_hearth_static_fire_surfaces(c)

func _build_roaring_hearth(_stone_mat: Material, _pillar_mat: Material, brass_mat: Material, crimson_mat: Material, _oak_mat: Material) -> void:
	var hearth_glb: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/hearth_fireplace.glb")
	if hearth_glb != null:
		hearth_glb.name = "SculptedHearthFireplace3D"
		hearth_glb.position = Vector3(0.0, 0.0, -14.15)
		hearth_glb.scale = Vector3(1.05, 1.05, 0.62)
		_clean_hearth_static_fire_surfaces(hearth_glb)
		_set_shadows_recursive(hearth_glb, false)
		add_child(hearth_glb)

	var fire_logs: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/props/camp_fire.glb")
	if fire_logs != null:
		fire_logs.position = Vector3(0.0, 0.05, -14.15)
		fire_logs.scale = Vector3(1.55, 0.72, 0.95)
		_set_shadows_recursive(fire_logs, false)
		add_child(fire_logs)

	for bx: float in [-4.5, 4.5]:
		_add_decor_slab(Vector3(bx, 5.4, -14.92), Vector3(1.2, 3.4, 0.06), crimson_mat)
		_add_decor_slab(Vector3(bx, 7.12, -14.90), Vector3(1.36, 0.10, 0.10), brass_mat)

	var hearth_body := StaticBody3D.new()
	hearth_body.name = "HearthFireSolidBody"
	hearth_body.collision_layer = 1
	hearth_body.position = Vector3(0.0, 1.40, -14.15)
	var hcol := CollisionShape3D.new()
	var hbox := BoxShape3D.new()
	hbox.size = Vector3(5.4, 2.8, 2.15)
	hcol.shape = hbox
	hearth_body.add_child(hcol)
	add_child(hearth_body)

	# Single unified wide hearth fire flipbook + rising embers rising warmly above the hearth logs & throne sightline!
	var hearth_fire: Node3D = _make_fire_flipbook_assembly(Vector3(0.0, 1.42, -14.05), 1.95, 16, true, 0.85)
	add_child(hearth_fire)

	_hearth_light = OmniLight3D.new()
	_hearth_light.light_color = Color(1.0, 0.56, 0.22)
	_hearth_light.light_energy = 4.2
	_hearth_light.omni_range = 18.0
	_hearth_light.shadow_enabled = false
	_hearth_light.position = Vector3(0.0, 2.0, -13.1)
	add_child(_hearth_light)

func _build_armory_rack(oak_mat: Material, brass_mat: Material, dark_iron_mat: Material) -> void:
	var ar_body := StaticBody3D.new()
	ar_body.name = "ArmoryRackSolidBody"
	ar_body.collision_layer = 1
	ar_body.position = Vector3(6.25, 1.25, 0.0)
	var ar_col := CollisionShape3D.new()
	var ar_box := BoxShape3D.new()
	ar_box.size = Vector3(1.85, 2.50, 3.65)
	ar_col.shape = ar_box
	ar_body.add_child(ar_col)
	add_child(ar_body)
	_add_contact_shadow(Vector3(6.2, 0.008, 0.0), Vector2(1.45, 3.45), 0.52)

	_add_decor_slab(Vector3(6.35, 0.08, 0.0), Vector3(0.75, 0.16, 2.65), oak_mat)
	_add_decor_slab(Vector3(6.48, 1.02, -1.18), Vector3(0.14, 1.95, 0.14), oak_mat)
	_add_decor_slab(Vector3(6.48, 1.02, 1.18), Vector3(0.14, 1.95, 0.14), oak_mat)
	_add_decor_slab(Vector3(6.42, 0.88, 0.0), Vector3(0.10, 0.10, 2.48), dark_iron_mat)
	_add_decor_slab(Vector3(6.42, 1.62, 0.0), Vector3(0.12, 0.12, 2.48), brass_mat)
	for at_z: float in [-2.6, 2.6]:
		var armor_glb: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/armor_trophy.glb")
		if armor_glb != null:
			armor_glb.position = Vector3(7.55, 0.0, at_z)
			armor_glb.rotation_degrees.y = -90.0
			_set_shadows_recursive(armor_glb, false)
			add_child(armor_glb)
	var anvil_glb: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/anvil_prop.glb")
	if anvil_glb != null:
		anvil_glb.position = Vector3(6.55, 0.0, 2.1)
		anvil_glb.scale = Vector3.ONE * 0.55
		_set_shadows_recursive(anvil_glb, false)
		add_child(anvil_glb)

	var rack_weapons: Array = [
		["res://assets/models/weapons/wpn_garamov_longsword.glb", Vector3(6.05, 1.05, -0.78), Vector3(0.0, 90.0, 12.0)],
		["res://assets/models/weapons/wpn_black_banner_halberd.glb", Vector3(6.05, 0.95, 0.0), Vector3(0.0, 90.0, 8.0)],
		["res://assets/models/weapons/wpn_kite_shield.glb", Vector3(5.98, 1.15, 0.82), Vector3(0.0, -90.0, 0.0)],
		["res://assets_3d/keep/sword_of_victory.glb", Vector3(6.22, 0.15, -1.35), Vector3(0.0, -90.0, 0.0)]
	]
	for rw: Variant in rack_weapons:
		var a: Array = rw as Array
		var w_inst: Node3D = WeaponSocketRig.load_glb_instance(str(a[0]))
		if w_inst != null:
			w_inst.position = a[1] as Vector3
			w_inst.rotation_degrees = a[2] as Vector3
			WeaponSocketRig.apply_matte_weapon_materials(w_inst)
			_set_shadows_recursive(w_inst, false)
			add_child(w_inst)

	var armory_interact := _make_interact_prop("ArmoryInteract", Vector3(5.25, 1.0, 0.0), Vector3(1.5, 2.2, 3.3), "Swap Weapon at Blackthorne Armory", func(p: Node) -> void:
		if p is EldarController:
			var wname: String = (p as EldarController).cycle_armory_weapon()
			CampaignState.add_chronicle("Eldar Garamov equipped %s from the Blackthorne Armory." % wname)
	)
	add_child(armory_interact)

func _make_keep_floor_material() -> Material:
	var sh: Shader = load("res://shaders/keep_floor.gdshader") as Shader
	var alb: Texture2D = Vault.load_pbr_tex("slate_floor", "albedo")
	var nrm: Texture2D = Vault.load_pbr_tex("slate_floor", "normal")
	var rgh: Texture2D = Vault.load_pbr_tex("slate_floor", "roughness")
	if sh != null and alb != null and nrm != null and rgh != null:
		var sm := ShaderMaterial.new()
		sm.shader = sh
		sm.set_shader_parameter("albedo_tex", alb)
		sm.set_shader_parameter("normal_tex", nrm)
		sm.set_shader_parameter("rough_tex", rgh)
		sm.set_shader_parameter("use_pbr_maps", true)
		sm.set_shader_parameter("tile_scale", 0.34)
		sm.set_shader_parameter("grout_darken", 0.56)
		return sm
	return Vault.make_pbr_material("slate_floor", Color(0.28, 0.30, 0.34), Vector3(0.32, 0.32, 0.32), true, 0.84, 0.02, 0.95)

func _compute_mesh_aabb(node: Node3D, parent_xf: Transform3D = Transform3D.IDENTITY) -> Dictionary:
	var has_box: bool = false
	var combined := AABB()
	var cur_xf: Transform3D = parent_xf * node.transform
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		if mi.mesh != null:
			var local_aabb: AABB = mi.mesh.get_aabb()
			for i: int in range(8):
				var corner: Vector3 = cur_xf * local_aabb.get_endpoint(i)
				if not has_box:
					combined = AABB(corner, Vector3.ZERO)
					has_box = true
				else:
					combined = combined.expand(corner)
	for child: Node in node.get_children():
		if child is Node3D:
			var sub: Dictionary = _compute_mesh_aabb(child as Node3D, cur_xf)
			if bool(sub["valid"]):
				if not has_box:
					combined = sub["aabb"] as AABB
					has_box = true
				else:
					combined = combined.merge(sub["aabb"] as AABB)
	return { "valid": has_box, "aabb": combined }

func _load_glb_grounded(res_path: String, uniform_scale: float, sink_y: float = 0.01) -> Node3D:
	var inst: Node3D = WeaponSocketRig.load_glb_instance(res_path)
	if inst == null:
		return null
	var wrapper := Node3D.new()
	wrapper.add_child(inst)
	var res: Dictionary = _compute_mesh_aabb(inst)
	inst.scale = Vector3.ONE * uniform_scale
	if bool(res["valid"]):
		var aabb: AABB = res["aabb"] as AABB
		var center: Vector3 = aabb.get_center()
		inst.position = Vector3(-center.x * uniform_scale, -aabb.position.y * uniform_scale - sink_y, -center.z * uniform_scale)
	return wrapper

func _add_contact_shadow(pos: Vector3, size_xz: Vector2, alpha: float = 0.52) -> void:
	if _contact_shadow_tex == null:
		var grad := Gradient.new()
		grad.offsets = PackedFloat32Array([0.0, 0.55, 1.0])
		grad.colors = PackedColorArray([Color(0.01, 0.01, 0.01, 1.0), Color(0.01, 0.01, 0.01, 0.42), Color(0.01, 0.01, 0.01, 0.0)])
		_contact_shadow_tex = GradientTexture2D.new()
		_contact_shadow_tex.gradient = grad
		_contact_shadow_tex.fill = GradientTexture2D.FILL_RADIAL
		_contact_shadow_tex.fill_from = Vector2(0.5, 0.5)
		_contact_shadow_tex.fill_to = Vector2(0.5, 0.0)
		_contact_shadow_tex.width = 32
		_contact_shadow_tex.height = 32
	var mi := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = size_xz
	mi.mesh = pm
	var smat := StandardMaterial3D.new()
	smat.albedo_texture = _contact_shadow_tex
	smat.albedo_color = Color(1.0, 1.0, 1.0, alpha)
	smat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	smat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	smat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	mi.material_override = smat
	mi.position = Vector3(pos.x, maxf(0.008, pos.y), pos.z)
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)

func _get_fire_flipbook_material() -> ShaderMaterial:
	if _fire_flipbook_mat != null:
		return _fire_flipbook_mat
	var cell: int = 32
	var grid: int = 4
	var img: Image = Image.create(cell * grid, cell * grid, false, Image.FORMAT_RGBA8)
	for frame: int in range(grid * grid):
		var fx: int = (frame % grid) * cell
		var fy: int = (frame / grid) * cell
		var ph: float = float(frame) * (TAU / float(grid * grid))
		for y: int in range(cell):
			var vy: float = 1.0 - (float(y) / float(cell - 1)) # 0=base, 1=tip
			var sway: float = sin(vy * 5.2 - ph) * 0.11 * vy + cos(vy * 8.5 + ph * 2.0) * 0.05 * vy
			var half_w: float = maxf(0.03, sin(pow(vy, 0.68) * PI) * 0.42 * (1.0 - vy * 0.28))
			for x: int in range(cell):
				var ux: float = (float(x) / float(cell - 1)) - 0.5 - sway
				var rad: float = absf(ux) / half_w
				var lick: float = 0.85 + 0.15 * sin(ux * 18.0 + vy * 12.0 - ph * 2.0)
				var shape: float = clampf(1.0 - rad * rad, 0.0, 1.0) * lick
				shape *= smoothstep(0.0, 0.18, vy) * smoothstep(1.0, 0.72, vy)
				var core: float = clampf((1.0 - rad * 1.35) * smoothstep(0.08, 0.55, vy) * (1.0 - smoothstep(0.55, 0.92, vy)), 0.0, 1.0)
				var col := Color(
					1.0,
					lerpf(0.32, 0.92, core),
					lerpf(0.05, 0.46, core),
					clampf(pow(shape, 1.25), 0.0, 1.0)
				)
				img.set_pixel(fx + x, fy + y, col)
	_fire_flipbook_tex = ImageTexture.create_from_image(img)
	var sh: Shader = load("res://shaders/keep_fire_flipbook.gdshader") as Shader
	_fire_flipbook_mat = ShaderMaterial.new()
	_fire_flipbook_mat.shader = sh
	_fire_flipbook_mat.set_shader_parameter("flipbook_tex", _fire_flipbook_tex)
	_fire_flipbook_mat.set_shader_parameter("h_frames", 4)
	_fire_flipbook_mat.set_shader_parameter("v_frames", 4)
	_fire_flipbook_mat.set_shader_parameter("anim_fps", 16.0)
	_fire_flipbook_mat.set_shader_parameter("intensity", 1.55)
	return _fire_flipbook_mat

func _get_soft_ember_texture() -> GradientTexture2D:
	if _ember_soft_tex != null:
		return _ember_soft_tex
	var grad := Gradient.new()
	grad.offsets = PackedFloat32Array([0.0, 0.42, 1.0])
	grad.colors = PackedColorArray([Color(1.0, 0.94, 0.78, 1.0), Color(1.0, 0.52, 0.12, 0.65), Color(0.6, 0.12, 0.02, 0.0)])
	_ember_soft_tex = GradientTexture2D.new()
	_ember_soft_tex.gradient = grad
	_ember_soft_tex.fill = GradientTexture2D.FILL_RADIAL
	_ember_soft_tex.fill_from = Vector2(0.5, 0.5)
	_ember_soft_tex.fill_to = Vector2(0.5, 0.0)
	_ember_soft_tex.width = 24
	_ember_soft_tex.height = 24
	return _ember_soft_tex

func _make_fire_flipbook_assembly(pos: Vector3, scale_mult: float, count: int, with_sparks: bool = true, spread_x: float = 0.0) -> Node3D:
	var root := Node3D.new()
	root.position = pos

	var flame := GPUParticles3D.new()
	flame.amount = count
	flame.lifetime = 0.68
	var pmat := ParticleProcessMaterial.new()
	if spread_x > 0.01:
		pmat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
		pmat.emission_box_extents = Vector3(spread_x, 0.06, 0.14)
	else:
		pmat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_RING
		pmat.emission_ring_radius = 0.07 * scale_mult
		pmat.emission_ring_inner_radius = 0.0
		pmat.emission_ring_height = 0.03
	pmat.direction = Vector3(0.0, 1.0, 0.0)
	pmat.spread = 8.0
	pmat.initial_velocity_min = 0.36 * scale_mult
	pmat.initial_velocity_max = 0.88 * scale_mult
	pmat.gravity = Vector3(0.0, 0.32, 0.0)
	pmat.scale_min = 0.62 * scale_mult
	pmat.scale_max = 1.05 * scale_mult
	var sc_curve := Curve.new()
	sc_curve.add_point(Vector2(0.0, 0.78))
	sc_curve.add_point(Vector2(0.35, 1.0))
	sc_curve.add_point(Vector2(1.0, 0.20))
	var sc_tex := CurveTexture.new()
	sc_tex.curve = sc_curve
	pmat.scale_curve = sc_tex
	var cgrad := Gradient.new()
	cgrad.offsets = PackedFloat32Array([0.0, 0.45, 0.82, 1.0])
	cgrad.colors = PackedColorArray([
		Color(1.0, 0.86, 0.44, 0.86),
		Color(0.98, 0.44, 0.09, 0.68),
		Color(0.60, 0.14, 0.03, 0.26),
		Color(0.18, 0.04, 0.01, 0.0)
	])
	var cramp := GradientTexture1D.new()
	cramp.gradient = cgrad
	pmat.color_ramp = cramp
	flame.process_material = pmat

	var q := QuadMesh.new()
	q.size = Vector2(0.24, 0.46)
	q.material = _get_fire_flipbook_material()
	flame.draw_pass_1 = q
	root.add_child(flame)

	if with_sparks:
		var sparks := GPUParticles3D.new()
		sparks.amount = maxi(8, count / 2)
		sparks.lifetime = 1.35
		var smat := ParticleProcessMaterial.new()
		smat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
		smat.emission_sphere_radius = 0.10 * scale_mult
		smat.direction = Vector3(0.0, 1.0, 0.0)
		smat.spread = 24.0
		smat.initial_velocity_min = 0.65 * scale_mult
		smat.initial_velocity_max = 1.40 * scale_mult
		smat.gravity = Vector3(0.05, 0.18, 0.02)
		var egrad := Gradient.new()
		egrad.offsets = PackedFloat32Array([0.0, 0.55, 1.0])
		egrad.colors = PackedColorArray([
			Color(1.0, 0.82, 0.34, 0.94),
			Color(1.0, 0.40, 0.07, 0.68),
			Color(0.50, 0.10, 0.02, 0.0)
		])
		var eramp := GradientTexture1D.new()
		eramp.gradient = egrad
		smat.color_ramp = eramp
		sparks.process_material = smat

		var eq := QuadMesh.new()
		eq.size = Vector2(0.026, 0.026)
		var eqmat := StandardMaterial3D.new()
		eqmat.albedo_texture = _get_soft_ember_texture()
		eqmat.vertex_color_use_as_albedo = true
		eqmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		eqmat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
		eqmat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
		eqmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		eqmat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
		eq.material = eqmat
		sparks.draw_pass_1 = eq
		root.add_child(sparks)

	return root

func _set_shadows_recursive(node: Node, enabled: bool) -> void:
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		if mi.name == "SplitShadowProxy3D":
			return
		mi.cast_shadow = (
			GeometryInstance3D.SHADOW_CASTING_SETTING_ON if enabled
			else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		)
	for c: Node in node.get_children():
		_set_shadows_recursive(c, enabled)

# --- Procedural Sculpted ArrayMesh Builders (ZERO BoxMesh/CylinderMesh/SphereMesh primitives!) ---

func _append_slab_to_st(st: SurfaceTool, xf: Transform3D, sz: Vector3) -> void:
	var hx: float = sz.x * 0.5
	var hy: float = sz.y * 0.5
	var hz: float = sz.z * 0.5
	var faces: Array = [
		[Vector3(0, 1, 0), Vector3(-hx, hy, -hz), Vector3(hx, hy, -hz), Vector3(hx, hy, hz), Vector3(-hx, hy, hz)],
		[Vector3(0, -1, 0), Vector3(-hx, -hy, hz), Vector3(hx, -hy, hz), Vector3(hx, -hy, -hz), Vector3(-hx, -hy, -hz)],
		[Vector3(0, 0, 1), Vector3(-hx, -hy, hz), Vector3(-hx, hy, hz), Vector3(hx, hy, hz), Vector3(hx, -hy, hz)],
		[Vector3(0, 0, -1), Vector3(hx, -hy, -hz), Vector3(hx, hy, -hz), Vector3(-hx, hy, -hz), Vector3(-hx, -hy, -hz)],
		[Vector3(1, 0, 0), Vector3(hx, -hy, hz), Vector3(hx, hy, hz), Vector3(hx, hy, -hz), Vector3(hx, -hy, -hz)],
		[Vector3(-1, 0, 0), Vector3(-hx, -hy, -hz), Vector3(-hx, hy, -hz), Vector3(-hx, hy, hz), Vector3(-hx, -hy, hz)],
	]
	var uvs: Array[Vector2] = [Vector2(0, 0), Vector2(1, 0), Vector2(1, 1), Vector2(0, 1)]
	for f: Variant in faces:
		var arr: Array = f as Array
		var nrm: Vector3 = (xf.basis * (arr[0] as Vector3)).normalized()
		var p0: Vector3 = xf * (arr[1] as Vector3)
		var p1: Vector3 = xf * (arr[2] as Vector3)
		var p2: Vector3 = xf * (arr[3] as Vector3)
		var p3: Vector3 = xf * (arr[4] as Vector3)
		var pts: Array[Vector3] = [p0, p1, p2, p0, p2, p3]
		var uv_idx: Array[int] = [0, 1, 2, 0, 2, 3]
		for k: int in range(6):
			st.set_normal(nrm)
			st.set_uv(uvs[uv_idx[k]])
			st.add_vertex(pts[k])

func _build_procedural_slab_mesh(sz: Vector3) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	_append_slab_to_st(st, Transform3D.IDENTITY, sz)
	return st.commit()

func _build_sculpted_gothic_column_mesh(bottom_r: float, top_r: float, height: float) -> ArrayMesh:
	# Fluted 16-sided Gothic limestone column with stepped torus base molding and capital ring
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var half_h: float = height * 0.5
	var rings: Array[Vector2] = [
		Vector2(bottom_r * 1.18, -half_h),
		Vector2(bottom_r * 1.14, -half_h + 0.42),
		Vector2(bottom_r * 1.02, -half_h + 0.72),
		Vector2(bottom_r * 0.98, 0.0),
		Vector2(top_r * 0.98, half_h - 0.75),
		Vector2(top_r * 1.12, half_h - 0.42),
		Vector2(top_r * 1.18, half_h),
	]
	var segs: int = 16
	for r_i: int in range(rings.size() - 1):
		var r0: float = rings[r_i].x
		var y0: float = rings[r_i].y
		var r1: float = rings[r_i + 1].x
		var y1: float = rings[r_i + 1].y
		var v0: float = (y0 + half_h) / height
		var v1: float = (y1 + half_h) / height
		var flute0: float = 0.032 if (r_i >= 2 and r_i <= 4) else 0.0
		var flute1: float = 0.032 if (r_i + 1 >= 2 and r_i + 1 <= 4) else 0.0
		for s: int in range(segs):
			var a0: float = float(s) * TAU / float(segs)
			var a1: float = float(s + 1) * TAU / float(segs)
			var fl_s0: float = 1.0 - flute0 * (1.0 if (s % 2 == 1) else 0.0)
			var fl_s1: float = 1.0 - flute0 * (1.0 if ((s + 1) % 2 == 1) else 0.0)
			var fl_t0: float = 1.0 - flute1 * (1.0 if (s % 2 == 1) else 0.0)
			var fl_t1: float = 1.0 - flute1 * (1.0 if ((s + 1) % 2 == 1) else 0.0)
			var p00 := Vector3(cos(a0) * r0 * fl_s0, y0, sin(a0) * r0 * fl_s0)
			var p10 := Vector3(cos(a1) * r0 * fl_s1, y0, sin(a1) * r0 * fl_s1)
			var p11 := Vector3(cos(a1) * r1 * fl_t1, y1, sin(a1) * r1 * fl_t1)
			var p01 := Vector3(cos(a0) * r1 * fl_t0, y1, sin(a0) * r1 * fl_t0)
			var u0: float = float(s) / float(segs)
			var u1: float = float(s + 1) / float(segs)
			st.set_uv(Vector2(u0, v0)); st.add_vertex(p00)
			st.set_uv(Vector2(u1, v0)); st.add_vertex(p10)
			st.set_uv(Vector2(u1, v1)); st.add_vertex(p11)
			st.set_uv(Vector2(u0, v0)); st.add_vertex(p00)
			st.set_uv(Vector2(u1, v1)); st.add_vertex(p11)
			st.set_uv(Vector2(u0, v1)); st.add_vertex(p01)
	st.generate_normals()
	return st.commit()

func _append_lathe_profile_to_st(st: SurfaceTool, origin: Vector3, profile: Array[Vector2], segs: int) -> void:
	for i: int in range(profile.size() - 1):
		var r0: float = profile[i].x
		var y0: float = profile[i].y
		var r1: float = profile[i + 1].x
		var y1: float = profile[i + 1].y
		for s: int in range(segs):
			var a0: float = float(s) * TAU / float(segs)
			var a1: float = float(s + 1) * TAU / float(segs)
			var p00: Vector3 = origin + Vector3(cos(a0) * r0, y0, sin(a0) * r0)
			var p10: Vector3 = origin + Vector3(cos(a1) * r0, y0, sin(a1) * r0)
			var p11: Vector3 = origin + Vector3(cos(a1) * r1, y1, sin(a1) * r1)
			var p01: Vector3 = origin + Vector3(cos(a0) * r1, y1, sin(a0) * r1)
			st.add_vertex(p00); st.add_vertex(p10); st.add_vertex(p11)
			st.add_vertex(p00); st.add_vertex(p11); st.add_vertex(p01)

func _build_vargan_hearth_rug_mesh(rx: float, rz: float) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var segs: int = 24
	var ctr := Vector3(0.0, 0.016, 0.0)
	for s: int in range(segs):
		var a0: float = float(s) * TAU / float(segs)
		var a1: float = float(s + 1) * TAU / float(segs)
		var w0: float = 1.0 + 0.06 * sin(a0 * 5.0)
		var w1: float = 1.0 + 0.06 * sin(a1 * 5.0)
		var p0 := Vector3(cos(a0) * rx * w0, 0.008, sin(a0) * rz * w0)
		var p1 := Vector3(cos(a1) * rx * w1, 0.008, sin(a1) * rz * w1)
		st.set_normal(Vector3.UP); st.set_uv(Vector2(0.5, 0.5)); st.add_vertex(ctr)
		st.set_normal(Vector3.UP); st.set_uv(Vector2(0.5 + cos(a0) * 0.5, 0.5 + sin(a0) * 0.5)); st.add_vertex(p0)
		st.set_normal(Vector3.UP); st.set_uv(Vector2(0.5 + cos(a1) * 0.5, 0.5 + sin(a1) * 0.5)); st.add_vertex(p1)
	return st.commit()

func _add_decor_slab(pos: Vector3, sz: Vector3, mat: Material) -> void:
	_add_decor_slab_xform(Transform3D(Basis.IDENTITY, pos), sz, mat)

func _add_decor_slab_xform(xf: Transform3D, sz: Vector3, mat: Material) -> void:
	var key: int = mat.get_instance_id() if mat != null else 0
	if not _decor_batches.has(key):
		_decor_batches[key] = { "mat": mat, "items": [] }
	(_decor_batches[key]["items"] as Array).append([xf, sz])

func _flush_decor_batches() -> void:
	for key: Variant in _decor_batches.keys():
		var rec: Dictionary = _decor_batches[key] as Dictionary
		var mat: Material = rec["mat"] as Material
		var items: Array = rec["items"] as Array
		if items.is_empty():
			continue
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		for entry: Variant in items:
			var arr: Array = entry as Array
			_append_slab_to_st(st, arr[0] as Transform3D, arr[1] as Vector3)
		var mi := MeshInstance3D.new()
		mi.name = "DecorBatch_%d" % int(key)
		mi.mesh = st.commit()
		mi.material_override = mat
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.gi_mode = GeometryInstance3D.GI_MODE_STATIC
		add_child(mi)
	_decor_batches.clear()

func _add_static_masonry(n: String, pos: Vector3, sz: Vector3, mat: Material) -> void:
	var body := StaticBody3D.new()
	body.name = n
	body.collision_layer = 1
	body.position = pos
	var col := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = sz
	col.shape = shape
	body.add_child(col)
	var mi := MeshInstance3D.new()
	mi.mesh = _build_procedural_slab_mesh(sz)
	mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.gi_mode = GeometryInstance3D.GI_MODE_STATIC
	body.add_child(mi)
	add_child(body)

func _make_interact_prop(n: String, pos: Vector3, sz: Vector3, label_text: String, cb: Callable, max_dist: float = 2.75, min_dot: float = 0.78) -> KeepInteractable:
	var body := KeepInteractable.new()
	body.name = n
	body.position = pos
	body.configure(label_text, cb, max_dist, min_dot)
	var col := CollisionShape3D.new()
	var b := BoxShape3D.new()
	b.size = sz
	col.shape = b
	body.add_child(col)
	return body

func _build_archive_lectern(_oak_mat: Material, _brass_mat: Material) -> void:
	var lp := Vector3(-6.0, 0.0, 0.2)
	var lc_body := StaticBody3D.new()
	lc_body.name = "ArchiveLecternSolidBody"
	lc_body.collision_layer = 1
	lc_body.position = lp + Vector3(0.0, 0.65, 0.0)
	var lc_col := CollisionShape3D.new()
	var lc_box := BoxShape3D.new()
	lc_box.size = Vector3(0.95, 1.3, 0.82)
	lc_col.shape = lc_box
	lc_body.add_child(lc_col)
	add_child(lc_body)
	_add_contact_shadow(lp, Vector2(1.30, 1.18), 0.52)

	var lect_glb: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/lectern_book.glb")
	if lect_glb != null:
		lect_glb.name = "ArchiveLectern3D"
		lect_glb.position = lp
		lect_glb.rotation_degrees.y = 90.0
		lect_glb.scale = Vector3.ONE * 1.05
		_set_shadows_recursive(lect_glb, false)
		add_child(lect_glb)
	for bs_z: float in [-2.6, 2.8]:
		var bs_glb: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/bookshelf.glb")
		if bs_glb != null:
			bs_glb.position = Vector3(-8.8, 0.0, bs_z)
			bs_glb.rotation_degrees.y = 90.0
			bs_glb.scale = Vector3(1.0, 1.12, 0.45)
			_set_shadows_recursive(bs_glb, false)
			add_child(bs_glb)

	# Strictly restricted to 1.4m forward cone!
	var lect_interact := _make_interact_prop("ArchiveLecternInteract", lp + Vector3(0.55, 1.0, 0.0), Vector3(0.95, 1.55, 0.95), "Consult Great Survey Archive (%d Records)" % Vault.story_cards.size(), func(_p: Node) -> void:
		Events.keep_mode_requested.emit(false)
		CampaignState.add_chronicle("Eldar consulted the Great Survey Archive lectern inside Blackthorne Keep.")
		Events.archive_requested.emit()
	, 1.40, 0.78)
	add_child(lect_interact)

func _build_vargan_companion(rug_mat: Material) -> void:
	var home_pos := Vector3(-3.95, 0.0, -4.45)
	# Sculpted woven highland wool hearth rug beneath Vargan's resting spot
	var rug_mi := MeshInstance3D.new()
	rug_mi.name = "VarganHearthRug3D"
	rug_mi.mesh = _build_vargan_hearth_rug_mesh(1.15, 0.95)
	rug_mi.material_override = rug_mat
	rug_mi.position = home_pos
	rug_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(rug_mi)

	var root := Node3D.new()
	root.name = "VarganWolf3D"
	root.position = home_pos
	root.rotation_degrees.y = 32.0
	add_child(root)
	_vargan_node = root
	_add_contact_shadow(home_pos, Vector2(1.45, 1.55), 0.58)

	var wolf_glb: Node3D = _load_glb_grounded("res://assets/models/characters/char_vargan_wolf.glb", 1.08, 0.0)
	if wolf_glb != null:
		wolf_glb.position = Vector3.ZERO
		_set_shadows_recursive(wolf_glb, false)
		root.add_child(wolf_glb)

	_vargan_solid = StaticBody3D.new()
	_vargan_solid.name = "VarganSolidBody"
	_vargan_solid.collision_layer = 1
	_vargan_solid.position = home_pos + Vector3(0.0, 0.55, 0.0)
	var vc_shape := CollisionShape3D.new()
	var vcap := CapsuleShape3D.new()
	vcap.radius = 0.52
	vcap.height = 1.15
	vc_shape.shape = vcap
	_vargan_solid.add_child(vc_shape)
	add_child(_vargan_solid)

	_vargan_interact = _make_interact_prop("VarganInteract", home_pos + Vector3(0.0, 0.65, 0.0), Vector3(1.8, 1.5, 1.8), "Pet / Command Heel — Vargan (Highland Wolf)", func(_p: Node) -> void:
		if living_court != null:
			living_court.call("on_vargan_interact")
	)
	add_child(_vargan_interact)

func get_projected_nameplates() -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	var focused_id: String = eldar.get_focused_interactable_id() if (eldar != null and is_instance_valid(eldar)) else ""
	for npc: CourtNPC in _court_npcs:
		if is_instance_valid(npc):
			out.append({
				"id": npc.character_id,
				"name": npc.display_name,
				"title": npc.role_title,
				"pos": npc.global_position + Vector3(0.0, 2.02, 0.0),
				"focused": (focused_id == npc.character_id)
			})
	if _vargan_node != null and is_instance_valid(_vargan_node):
		out.append({
			"id": "vargan",
			"name": "Vargan",
			"title": "Highland Hound-Wolf",
			"pos": _vargan_node.global_position + Vector3(0.0, 1.25, 0.0),
			"focused": (focused_id == "vargan")
		})
	return out

func get_vargan_aabb_volume() -> float:
	if _vargan_node == null or not is_instance_valid(_vargan_node) or not _vargan_node.is_visible_in_tree():
		return 0.0
	var res: Dictionary = _compute_mesh_aabb(_vargan_node)
	if not bool(res["valid"]):
		return 0.0
	var sz: Vector3 = (res["aabb"] as AABB).size
	return sz.x * sz.y * sz.z

func get_courtier_max_arm_angle_deg() -> float:
	var worst: float = 0.0
	for npc: CourtNPC in _court_npcs:
		if is_instance_valid(npc) and npc.rig != null and npc.character_id != "cedric_ravenshield":
			worst = maxf(worst, npc.rig.get_upper_arm_angle_from_vertical_deg())
	return worst

func has_any_circular_base_stands() -> bool:
	var roots: Array[Node] = []
	if _vargan_node != null and is_instance_valid(_vargan_node):
		roots.append(_vargan_node)
	for npc: CourtNPC in _court_npcs:
		if is_instance_valid(npc):
			roots.append(npc)
	while not roots.is_empty():
		var cur: Node = roots.pop_back() as Node
		if cur is MeshInstance3D:
			var mi: MeshInstance3D = cur as MeshInstance3D
			if mi.mesh is CylinderMesh:
				return true
			var nm: String = mi.name.to_lower()
			if nm.contains("stand") or nm.contains("plinth") or nm.contains("pedestal"):
				return true
		for c: Node in cur.get_children():
			roots.append(c)
	return false

func has_eldar_in_interactables() -> bool:
	for child: Node in get_children():
		if child is StaticBody3D and ((child as StaticBody3D).collision_layer & (1 << 5)) != 0:
			if child is CourtNPC and (child as CourtNPC).character_id == "eldar_garamov":
				return true
			if child.has_method("get_interact_label"):
				if str(child.call("get_interact_label")).contains("Eldar Garamov"):
					return true
	return false

func _build_hall_dust_motes() -> void:
	var gp := GPUParticles3D.new()
	gp.name = "HallDustMotes3D"
	gp.position = Vector3(-7.4, 3.6, -2.0)
	gp.amount = 36
	gp.lifetime = 9.0
	var pmat := ParticleProcessMaterial.new()
	pmat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	pmat.emission_box_extents = Vector3(2.2, 2.4, 7.2)
	pmat.direction = Vector3(0.15, -0.05, 0.04)
	pmat.spread = 35.0
	pmat.initial_velocity_min = 0.03
	pmat.initial_velocity_max = 0.09
	pmat.gravity = Vector3(0.0, -0.01, 0.0)
	pmat.scale_min = 0.012
	pmat.scale_max = 0.026
	gp.process_material = pmat
	var q := QuadMesh.new()
	q.size = Vector2(0.045, 0.045)
	var fgrad := Gradient.new()
	fgrad.offsets = PackedFloat32Array([0.0, 0.5, 1.0])
	fgrad.colors = PackedColorArray([Color(1.0, 0.90, 0.72, 0.14), Color(0.95, 0.85, 0.65, 0.06), Color(1, 1, 1, 0.0)])
	var ftex := GradientTexture2D.new()
	ftex.gradient = fgrad
	ftex.fill = GradientTexture2D.FILL_RADIAL
	ftex.fill_from = Vector2(0.5, 0.5)
	ftex.fill_to = Vector2(0.5, 0.0)
	ftex.width = 16
	ftex.height = 16
	var qmat := StandardMaterial3D.new()
	qmat.albedo_texture = ftex
	qmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	qmat.blend_mode = BaseMaterial3D.BLEND_MODE_MIX
	qmat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	qmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	qmat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	q.material = qmat
	gp.draw_pass_1 = q
	add_child(gp)

func _spawn_eldar_and_court() -> void:
	eldar = EldarController.new()
	eldar.name = "EldarGaramov3D"
	eldar.position = Vector3(0.0, 0.028, 6.2)
	add_child(eldar)
	eldar.rig.rotation_degrees.y = 180.0

	# Canonical Blackthorne Royal Court arranged in living conversational groups with strict >= 1.5m brazier & prop clearance!
	var npcs: Array = [
<<<<<<< HEAD
		# Inner Sovereign Council & Paired Micro-Routines
		["aliya_jamiyeva", "Aliya Jamiyeva", "Sovereign Consort", Vector3(-3.0, 0.0, -3.5), 24.0, Vault.get_character_glb("aliya_jamiyeva"), "", &"none", Color.WHITE, &"sculpted"],
		["cedric_ravenshield", "Cedric Ravenshield", "Black Banner Marshal", Vector3(3.05, 0.0, -4.15), -40.0, Vault.get_character_glb("cedric_ravenshield"), "", &"none", Color.WHITE, &"sculpted"],
		["kael_draven", "Ser Kael Draven", "Black Banner Officer", Vector3(4.35, 0.0, -4.95), 140.0, Vault.get_character_glb("kael_draven"), "", &"none", Color.WHITE, &"sculpted"],
		["korvin_varga", "Korvin Varga", "Deep Reach Master Engineer", Vector3(-3.3, 0.0, -0.4), 48.0, Vault.get_character_glb("korvin_varga"), "", &"none", Color.WHITE, &"sculpted"],
		["alistair_penrose", "Lord Alistair Penrose", "House Chancellor", Vector3(3.35, 0.0, -0.95), -145.0, Vault.get_character_glb("alistair_penrose"), "", &"none", Color.WHITE, &"sculpted"],
		["odran_voss", "Master Odran Voss", "Master Quartermaster", Vector3(3.35, 0.0, -2.75), -35.0, Vault.get_character_glb("odran_voss"), "", &"none", Color.WHITE, &"sculpted"],
		# Hearth Counsel Pair (Mistress Elowen & Serella Garamov — >= 4.1m clear of all braziers!)
		["serella_garamov", "Serella Garamov", "House Advisor", Vector3(-2.65, 0.0, -9.85), 120.0, Vault.get_character_glb("serella_garamov"), "", &"none", Color.WHITE, &"sculpted"],
		["mistress_elowen", "Mistress Elowen", "Court Officer", Vector3(-1.35, 0.0, -10.55), -60.0, Vault.get_character_glb("mistress_elowen"), "", &"none", Color.WHITE, &"sculpted"],
		# Master Armorer inspecting blades at Armory Rack (clear of z=0 LOS ray!)
		["hadrik_stonehand", "Master Hadrik Stonehand", "Master Armorer", Vector3(4.75, 0.0, -1.65), 62.0, Vault.get_character_glb("hadrik_stonehand"), "", &"none", Color.WHITE, &"sculpted"],
		# Champions, Commanders & Colonnade Knights (all >= 1.8m clear of braziers & pillars!)
		["togrul_garamov", "Toğrul Garamov", "Personal Champion", Vector3(2.85, 0.0, -7.15), -22.0, Vault.get_character_glb("togrul_garamov"), "", &"none", Color.WHITE, &"sculpted"],
		["roderic_vale", "Lord Roderic Vale", "Banner Cavalry Commander", Vector3(-4.1, 0.0, 2.2), 64.0, Vault.get_character_glb("roderic_vale"), "", &"none", Color.WHITE, &"sculpted"],
		["garrick_morn", "Lord Garrick Morn", "Banner Provost Marshal", Vector3(4.1, 0.0, 2.2), -64.0, Vault.get_character_glb("garrick_morn"), "", &"none", Color.WHITE, &"sculpted"],
		["seraphine_ashford", "Dame Seraphine Ashford", "Black Banner Officer", Vector3(-3.75, 0.0, 4.55), 72.0, Vault.get_character_glb("seraphine_ashford"), "", &"none", Color.WHITE, &"sculpted"],
		["torren_reed", "Captain Torren Reed", "Banner Scoutmaster", Vector3(3.75, 0.0, 4.55), -72.0, Vault.get_character_glb("torren_reed"), "", &"none", Color.WHITE, &"sculpted"],
		["aldwin_crowe", "Ser Aldwin Crowe", "Black Banner Officer", Vector3(8.15, 0.0, 7.65), -84.0, Vault.get_character_glb("aldwin_crowe"), "", &"none", Color.WHITE, &"sculpted"],
=======
		# Inner Sovereign Council flanking the War Table & Hearth
		["aliya_jamiyeva", "Aliya Garamov", "Grand Duchess · First Civil Regent", Vector3(-3.0, 0.0, -3.5), 24.0, Vault.get_character_glb("aliya_jamiyeva"), "", &"none", Color.WHITE, &"sculpted"],
		["cedric_ravenshield", "Cedric Ravenshield", "Black Banner Marshal", Vector3(3.0, 0.0, -3.5), -24.0, Vault.get_character_glb("cedric_ravenshield"), "", &"none", Color.WHITE, &"sculpted"],
		["korvin_varga", "Korvin Varga", "Deep Reach Master Engineer", Vector3(-3.4, 0.0, -0.4), 48.0, Vault.get_character_glb("korvin_varga"), "", &"none", Color.WHITE, &"sculpted"],
		["alistair_penrose", "Lord Alistair Penrose", "House Chancellor", Vector3(3.4, 0.0, -0.4), -48.0, Vault.get_character_glb("alistair_penrose"), "", &"none", Color.WHITE, &"sculpted"],
		["serella_garamov", "Serella Garamov", "House Advisor", Vector3(-3.3, 0.0, -6.6), 18.0, Vault.get_character_glb("serella_garamov"), "", &"none", Color.WHITE, &"sculpted"],
		["togrul_garamov", "Toğrul Garamov", "Personal Champion", Vector3(3.3, 0.0, -6.6), -18.0, Vault.get_character_glb("togrul_garamov"), "", &"none", Color.WHITE, &"sculpted"],
		# Black Banner Senior Commanders & Officers along East/West Nave (>=2.3m separation)
		["roderic_vale", "Lord Roderic Vale", "Banner Cavalry Commander", Vector3(-4.4, 0.0, 2.2), 64.0, Vault.get_character_glb("roderic_vale"), "", &"none", Color.WHITE, &"sculpted"],
		["garrick_morn", "Lord Garrick Morn", "Banner Provost Marshal", Vector3(4.4, 0.0, 2.2), -64.0, Vault.get_character_glb("garrick_morn"), "", &"none", Color.WHITE, &"sculpted"],
		["seraphine_ashford", "Dame Seraphine Ashford", "Black Banner Officer", Vector3(-4.4, 0.0, 4.8), 72.0, Vault.get_character_glb("seraphine_ashford"), "", &"none", Color.WHITE, &"sculpted"],
		["torren_reed", "Captain Torren Reed", "Banner Scoutmaster", Vector3(4.4, 0.0, 4.8), -72.0, Vault.get_character_glb("torren_reed"), "", &"none", Color.WHITE, &"sculpted"],
		["kael_draven", "Ser Kael Draven", "Black Banner Officer", Vector3(-4.4, 0.0, 7.4), 82.0, Vault.get_character_glb("kael_draven"), "", &"none", Color.WHITE, &"sculpted"],
		["aldwin_crowe", "Ser Aldwin Crowe", "Black Banner Officer", Vector3(4.4, 0.0, 7.4), -82.0, Vault.get_character_glb("aldwin_crowe"), "", &"none", Color.WHITE, &"sculpted"],
>>>>>>> fb4337cc9fd6a7b1d48e6fa92eb887c86e45c408
		["lucien_veyne", "Lord Lucien Veyne", "Senior Officer", Vector3(-4.6, 0.0, -9.4), 28.0, Vault.get_character_glb("lucien_veyne"), "", &"none", Color.WHITE, &"sculpted"],
		["harlan_wycliffe", "Harlan Wycliffe", "Black Banner Officer", Vector3(4.6, 0.0, -9.4), -28.0, Vault.get_character_glb("harlan_wycliffe"), "", &"none", Color.WHITE, &"sculpted"],
		["edric_stoneward", "Master Edric Stoneward", "Banner Engineering Chief", Vector3(-4.15, 0.0, -6.55), 62.0, Vault.get_character_glb("edric_stoneward"), "", &"none", Color.WHITE, &"sculpted"],
		["tavian_rusk", "Tavian Rusk", "Banner Sergeant Major", Vector3(5.6, 0.0, -3.2), -72.0, Vault.get_character_glb("tavian_rusk"), "", &"none", Color.WHITE, &"sculpted"],
		["edran_thalen", "Master Edran Thalen", "Academy Headmaster", Vector3(-8.4, 0.0, -4.8), 54.0, Vault.get_character_glb("edran_thalen"), "", &"none", Color.WHITE, &"sculpted"],
		["eveline_rosenthal", "Lady Eveline Rosenthal", "Household Envoy", Vector3(2.4, 0.0, -10.8), -18.0, Vault.get_character_glb("eveline_rosenthal"), "", &"none", Color.WHITE, &"sculpted"],
		["ysabet_marlowe", "Mistress Ysabet Marlowe", "Court Officer", Vector3(4.2, 0.0, 7.8), -80.0, Vault.get_character_glb("ysabet_marlowe"), "", &"none", Color.WHITE, &"sculpted"],
		["aveline_dorr", "Aveline Dorr", "Community Advocate", Vector3(-3.0, 0.0, 10.2), 145.0, Vault.get_character_glb("aveline_dorr"), "", &"none", Color.WHITE, &"sculpted"]
	]
	for spec_idx: int in range(npcs.size()):
		var arr: Array = npcs[spec_idx] as Array
		var npc := CourtNPC.new()
		npc.name = "NPC_" + str(arr[0])
		npc.position = arr[3] as Vector3
		npc.rotation_degrees.y = float(arr[4])
		add_child(npc)
		npc.setup_npc(str(arr[0]), str(arr[1]), str(arr[2]), str(arr[5]), str(arr[6]), arr[7] as StringName, arr[8] as Color, arr[9] as StringName)
		if spec_idx >= 6:
			_set_shadows_recursive(npc, false)
		npc.set_look_target(eldar)
		_court_npcs.append(npc)

func enter_keep() -> void:
	active = true
	visible = true
	_set_keep_particles_emitting(true)
	_set_keep_collision_enabled(true)
	eldar.position = Vector3(0.0, 0.028, 6.2)
	eldar.rig.rotation_degrees.y = 180.0
	eldar.active_control = true
	eldar.set_keep_mouse_captured(true)
	eldar.camera.make_current()
	if living_court != null:
		living_court.call("refresh_skeleton_lod_now", eldar)
	AudioManager.play_mood("court")

func does_eldar_intersect_throne_chair() -> bool:
	if eldar == null or not is_instance_valid(eldar):
		return false
	var chair_pos := Vector3(0.0, 0.0, -4.45)
	var d_xz: float = Vector2(eldar.position.x - chair_pos.x, eldar.position.z - chair_pos.z).length()
	return d_xz < 1.15

func verify_furniture_blocks_eldar() -> bool:
	if eldar == null or not is_instance_valid(eldar) or not is_inside_tree():
		return false
	var space: PhysicsDirectSpaceState3D = get_world_3d().direct_space_state
	var targets: Array[Array] = [
		[Vector3(4.5, 0.9, 0.0), Vector3(6.1, 0.9, 0.0), "ArmoryRackSolidBody"],
		[Vector3(0.0, 0.9, -6.2), Vector3(0.0, 0.9, -4.45), "ThroneChairSolidBody"],
		[Vector3(0.0, 0.9, -11.5), Vector3(0.0, 0.9, -14.15), "HearthFireSolidBody"]
	]
	for t_spec: Array in targets:
		var q := PhysicsRayQueryParameters3D.create(t_spec[0] as Vector3, t_spec[1] as Vector3, 1, [eldar.get_rid()])
		var h: Dictionary = space.intersect_ray(q)
		if h.is_empty():
			return false
		var col_n: Node = h.get("collider") as Node
		if col_n == null or col_n.name != str(t_spec[2]):
			return false
	return true

func verify_keep_locked_e_target_aliya() -> Dictionary:
	if eldar == null or not is_instance_valid(eldar):
		return { "ok": false, "prompt": "", "opened_id": "" }
	var saved_pos: Vector3 = eldar.position
	var saved_yaw: float = eldar._yaw
	var saved_pitch: float = eldar._pitch
	eldar.position = Vector3(-3.0, 0.028, -2.05)
	eldar._yaw = 0.0
	eldar._pitch = -0.05
	eldar.yaw_pivot.rotation.y = 0.0
	eldar.pitch_pivot.rotation.x = -0.05
	eldar._update_interaction_ray()
	var focused_id: String = eldar.get_focused_interactable_id()
	var prompt_lbl: String = eldar._locked_prompt_label
	var captured: Array[String] = [""]
	var cb := func(cid: String) -> void: captured[0] = cid
	Events.parley_requested.connect(cb)
	eldar.trigger_focused_interact()
	Events.parley_requested.disconnect(cb)
	if living_court != null:
		living_court.call("end_parley_framing", eldar)
	eldar.position = saved_pos
	eldar._yaw = saved_yaw
	eldar._pitch = saved_pitch
	eldar.yaw_pivot.rotation.y = saved_yaw
	eldar.pitch_pivot.rotation.x = saved_pitch
	return {
		"ok": (focused_id == "aliya_jamiyeva" and captured[0] == "aliya_jamiyeva"),
		"prompt": prompt_lbl,
		"opened_id": captured[0]
	}

func exit_keep() -> void:
	active = false
	visible = false
	_set_keep_particles_emitting(false)
	_set_keep_collision_enabled(false)
	if living_court != null:
		living_court.call("reset_on_exit", eldar)
	eldar.active_control = false
	eldar.set_keep_mouse_captured(false)
	Events.interact_prompt_changed.emit("", false)

func _set_keep_collision_enabled(enabled: bool) -> void:
	for child: Node in get_children():
		if child is StaticBody3D:
			var sb: StaticBody3D = child as StaticBody3D
			if sb is CourtNPC:
				sb.collision_layer = ((1 << 2) | (1 << 5)) if enabled else 0
			elif sb.name.ends_with("Interact"):
				sb.collision_layer = (1 << 5) if enabled else 0
			else:
				sb.collision_layer = 1 if enabled else 0

func _process(delta: float) -> void:
	if not active:
		return
	if living_court != null:
		living_court.call("step_living_court", delta, eldar)
