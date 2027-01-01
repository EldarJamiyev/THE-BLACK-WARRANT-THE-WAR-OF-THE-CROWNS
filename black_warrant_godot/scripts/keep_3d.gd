extends Node3D
## Keep3D — Walkable 3D Blackthorne Keep Great Hall (Native Godot 4.8 Vulkan Forward+, AgX Filmic Grading).
## Procedural sculpted masonry & fluted Gothic columns via KeepArchitectureBuilder (zero primitive meshes),
## static UPDATE_ONCE ReflectionProbe, OccluderInstance3D wall/column occlusion, 4x4 animated fire flipbooks,
## 2048px heraldic parchment War Table with 3D brass pins/wax seals, paired NPC routines, and living Vargan.

const _WeatherDirectorScript := preload("res://src/visuals/weather_season_director.gd")
const _LivingCourtScript := preload("res://src/keep/keep_living_court.gd")
const _KeepArch := preload("res://src/keep/keep_architecture_builder.gd")
const _PhantomCamScript := preload("res://src/visuals/phantom_camera_director.gd")
const _VolumetricBeamsScript := preload("res://src/visuals/volumetric_beam_director.gd")

var eldar: EldarController
var active: bool = false
var living_court: Node = null
var phantom_cam: Node3D = null
var volumetric_beams: Node3D = null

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
		phantom_cam = _PhantomCamScript.new()
		phantom_cam.name = "PhantomCameraDirector"
		add_child(phantom_cam)
		phantom_cam.call("setup", self, eldar.camera)
	if not Events.parley_requested.is_connected(_on_parley_requested):
		Events.parley_requested.connect(_on_parley_requested)

	living_court.call(
		"bind_lighting", _keep_env, _dawn_fill, _window_spots, _window_shaft_mats,
		_hearth_light, _brazier_lights, _candle_lights, _keep_probes
	)
	living_court.call("configure_court_routines", _court_npcs, _brazier_positions)
	living_court.call("bind_vargan", _vargan_node, _vargan_solid, _vargan_interact, Vector3(-3.95, 0.0, -4.45))
	volumetric_beams = _VolumetricBeamsScript.new()
	add_child(volumetric_beams)
	for wz: float in [-6.8, 0.0, 6.8]:
		var wb_basis := Basis.from_euler(Vector3(0.0, 0.0, deg_to_rad(50.0)))
		volumetric_beams.call("add_window_beam", Transform3D(wb_basis, Vector3(-10.8, 7.6, wz)), Color(0.84, 0.89, 0.98), 11.5, 1.85)
	volumetric_beams.call("add_lantern_cone", Transform3D(Basis.IDENTITY, Vector3(0.0, 4.4, -13.6)), Color(1.0, 0.68, 0.34), 4.6, 2.2)
	for bp: Vector3 in _brazier_positions:
		volumetric_beams.call("add_lantern_cone", Transform3D(Basis.IDENTITY, bp + Vector3(0.0, 3.2, 0.0)), Color(1.0, 0.72, 0.38), 3.6, 1.55)
	_collect_keep_particles(self)
	_set_keep_particles_emitting(false)
	_set_keep_collision_enabled(false)

func _build_keep_environment() -> Environment:
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR; env.background_color = Color(0.060, 0.072, 0.094)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.24, 0.27, 0.32); env.ambient_light_energy = 0.72
	_WeatherDirectorScript.configure_agx_environment(env, true)
	env.ssao_enabled = false; env.ssil_enabled = false; env.glow_enabled = false
	env.volumetric_fog_enabled = false; env.volumetric_fog_density = 0.0065
	env.volumetric_fog_albedo = Color(0.68, 0.74, 0.84)
	env.volumetric_fog_emission = Color(0.020, 0.016, 0.012)
	env.volumetric_fog_anisotropy = 0.50; env.volumetric_fog_length = 38.0
	return env

func _on_parley_requested(character_id: String) -> void:
	if active and living_court != null and eldar != null:
		living_court.call("frame_parley_npc", character_id, eldar)
		if phantom_cam != null:
			for npc: CourtNPC in _court_npcs:
				if is_instance_valid(npc) and npc.character_id == character_id:
					phantom_cam.call("frame_dialogue_ots", npc.global_position, eldar.global_position)
					break

func _on_eldar_mouse_capture_changed(captured: bool) -> void:
	if active and captured and living_court != null and eldar != null:
		living_court.call("end_parley_framing", eldar)
		if phantom_cam != null:
			phantom_cam.call("release_framing")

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
			gp.amount_ratio = minf(p_ratio, 0.45) if tier <= 2 else p_ratio
	for l_i: int in range(_brazier_lights.size()):
		var bl: OmniLight3D = _brazier_lights[l_i]
		if is_instance_valid(bl):
			bl.shadow_enabled = false
			bl.visible = (tier >= 3) or (l_i < 2)
	for cl: OmniLight3D in _candle_lights:
		if is_instance_valid(cl):
			cl.shadow_enabled = false
	if volumetric_beams != null and is_instance_valid(volumetric_beams):
		volumetric_beams.call("apply_from_settings")

func _build_great_hall() -> void:
	var stone_mat: StandardMaterial3D = Vault.make_pbr_material("castle_stone", Color(0.56, 0.57, 0.60), Vector3(0.28, 0.28, 0.28), true, 0.88, 0.02, 1.10)
	var pillar_mat: StandardMaterial3D = Vault.make_pbr_material("granite_cliff", Color(0.54, 0.56, 0.60), Vector3(0.36, 0.36, 0.36), true, 0.84, 0.02, 1.05)
	var floor_mat: Material = _make_keep_floor_material()
	var oak_mat: StandardMaterial3D = Vault.make_pbr_material("dark_oak", Color(0.40, 0.30, 0.22), Vector3(0.65, 0.65, 0.65), true, 0.74, 0.02, 0.95)
	var dark_iron_mat: StandardMaterial3D = Vault.make_pbr_material("forged_steel", Color(0.18, 0.19, 0.21), Vector3(1.2, 1.2, 1.2), true, 0.40, 0.76, 0.90)
	var brass_mat := StandardMaterial3D.new()
	brass_mat.albedo_color = Color(0.74, 0.58, 0.26); brass_mat.metallic = 0.82; brass_mat.roughness = 0.34
	var crimson_mat: StandardMaterial3D = Vault.make_pbr_material("wool_fabric", Color(0.38, 0.09, 0.10), Vector3(2.2, 2.2, 2.2), true, 0.90, 0.02, 0.90)

	_KeepArch.add_static_masonry(self, "HallFloor", Vector3(0.0, -0.25, 0.0), Vector3(24.0, 0.5, 32.0), floor_mat)
	_KeepArch.add_static_masonry(self, "NorthWall", Vector3(0.0, 5.5, -15.5), Vector3(24.0, 11.0, 1.0), stone_mat)
	_KeepArch.add_static_masonry(self, "SouthWall", Vector3(0.0, 5.5, 15.5), Vector3(24.0, 11.0, 1.0), stone_mat)
	_KeepArch.add_static_masonry(self, "WestWall", Vector3(-11.5, 5.5, 0.0), Vector3(1.0, 11.0, 32.0), stone_mat)
	_KeepArch.add_static_masonry(self, "EastWall", Vector3(11.5, 5.5, 0.0), Vector3(1.0, 11.0, 32.0), stone_mat)
	_KeepArch.add_static_masonry(self, "VaultCeiling", Vector3(0.0, 10.8, 0.0), Vector3(25.0, 0.6, 33.0), stone_mat)
	_KeepArch.build_keep_occluders(self)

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
	carpet_mi.name = "RoyalCarpetRunner3D"; carpet_mi.mesh = _KeepArch.build_procedural_slab_mesh(Vector3(5.4, 0.028, 22.8))
	carpet_mi.material_override = carpet_mat; carpet_mi.position = Vector3(0.0, 0.014, -1.5)
	carpet_mi.gi_mode = GeometryInstance3D.GI_MODE_STATIC; add_child(carpet_mi)

	var shared_column_mesh: ArrayMesh = _KeepArch.build_sculpted_gothic_column_mesh(0.68, 0.61, 10.0)
	for z_p: float in [-10.0, -3.5, 3.5, 10.0]:
		for x_p: float in [-7.2, 7.2]:
			var col_body := StaticBody3D.new(); col_body.collision_layer = 1; col_body.position = Vector3(x_p, 5.0, z_p)
			var cshape := CollisionShape3D.new(); var cbox := BoxShape3D.new(); cbox.size = Vector3(1.78, 10.0, 1.78)
			cshape.shape = cbox; col_body.add_child(cshape)
			var shaft := MeshInstance3D.new(); shaft.mesh = shared_column_mesh; shaft.material_override = pillar_mat
			shaft.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; shaft.gi_mode = GeometryInstance3D.GI_MODE_STATIC
			col_body.add_child(shaft); add_child(col_body)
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
				_KeepArch.set_shadows_recursive(wtorch, false); add_child(wtorch)
			if absf(z_p) < 5.0:
				add_child(_make_fire(Vector3(torch_x + (0.14 if x_p < 0.0 else -0.14), 3.62, z_p + 0.48), 0.50, 6, false))
		for arch_seg: int in range(7):
			var frac: float = float(arch_seg) / 6.0
			_add_decor_slab_xform(Transform3D(Basis(Vector3.FORWARD, -cos(frac * PI) * 0.42), Vector3(lerpf(-7.2, 7.2, frac), 8.4 + sin(frac * PI) * 2.1, z_p)), Vector3(2.6, 0.52, 0.62), pillar_mat)

	_KeepArch.build_gothic_dawn_windows(self, pillar_mat, Callable(self, "_add_decor_slab"), _window_spots, _window_shaft_mats)
	for cz: float in [-6.8, 1.8]:
		_build_iron_chandelier(Vector3(0.0, 10.6, cz), dark_iron_mat, brass_mat)
	_build_sculpted_war_table(oak_mat, brass_mat, crimson_mat, stone_mat)

	var chair_body := StaticBody3D.new(); chair_body.name = "ThroneChairSolidBody"
	chair_body.collision_layer = 1; chair_body.position = Vector3(0.0, 1.25, -4.45)
	var chair_col := CollisionShape3D.new(); var chair_box := BoxShape3D.new(); chair_box.size = Vector3(1.48, 2.50, 1.48)
	chair_col.shape = chair_box; chair_body.add_child(chair_col); add_child(chair_body)
	var throne_inst: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/throne_chair.glb")
	if throne_inst != null:
		throne_inst.name = "SovereignThroneChair3D"; throne_inst.position = Vector3(0.0, 0.0, -4.45)
		throne_inst.scale = Vector3.ONE * 0.90; _KeepArch.set_shadows_recursive(throne_inst, false); add_child(throne_inst)
	_add_contact_shadow(Vector3(0.0, 0.015, -4.45), Vector2(2.10, 1.75), 0.62)

	var crest_sh: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/parade_shield_crest.glb")
	if crest_sh != null:
		crest_sh.name = "SovereignHearthShieldCrest3D"; crest_sh.position = Vector3(0.0, 4.75, -13.95)
		_KeepArch.set_shadows_recursive(crest_sh, false); add_child(crest_sh)
	for ws_spec: Array in [
		[Vector3(-4.5, 4.1, -14.75), Vector3.ZERO], [Vector3(4.5, 4.1, -14.75), Vector3.ZERO],
		[Vector3(9.45, 3.6, -2.5), Vector3(0.0, -90.0, 0.0)], [Vector3(9.45, 3.6, 2.5), Vector3(0.0, -90.0, 0.0)]
	]:
		var wsh: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/wall_shield_medieval.glb")
		if wsh != null:
			wsh.position = ws_spec[0] as Vector3; wsh.rotation_degrees = ws_spec[1] as Vector3
			_KeepArch.set_shadows_recursive(wsh, false); add_child(wsh)

	_build_roaring_hearth(brass_mat, crimson_mat)
	for b_idx: int in range(_brazier_positions.size()):
		var sp: Vector3 = _brazier_positions[b_idx]
		var brazier: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/watch-brazier-heather.glb")
		if brazier != null:
			brazier.position = sp; brazier.scale = Vector3.ONE * 0.85; _KeepArch.set_shadows_recursive(brazier, false); add_child(brazier)
		_add_contact_shadow(sp, Vector2(1.25, 1.25), 0.55)
		add_child(_make_fire(sp + Vector3(0.0, 1.08, 0.0), 0.72, 8, b_idx < 2))

	for bl_spec: Array in [[Vector3(7.5, 3.2, 2.0), Color(1.0, 0.80, 0.54), 1.48, 15.0], [Vector3(-4.6, 2.8, 5.2), Color(0.95, 0.86, 0.74), 1.65, 13.5]]:
		var bl := OmniLight3D.new(); bl.light_color = bl_spec[1] as Color; bl.light_energy = float(bl_spec[2])
		bl.omni_range = float(bl_spec[3]); bl.shadow_enabled = false; bl.position = bl_spec[0] as Vector3
		add_child(bl); _brazier_lights.append(bl)

	for bench_spec: Array in [[Vector3(-8.4, 0.0, -7.2), 90.0], [Vector3(8.4, 0.0, -7.2), -90.0], [Vector3(-8.4, 0.0, 5.6), 90.0], [Vector3(8.4, 0.0, 5.6), -90.0]]:
		var bn: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/hall_bench.glb")
		if bn != null:
			bn.position = bench_spec[0] as Vector3; bn.rotation_degrees.y = float(bench_spec[1]); _KeepArch.set_shadows_recursive(bn, false); add_child(bn)
	for chest_spec: Array in [[Vector3(-7.6, 0.0, -11.4), 18.0], [Vector3(7.6, 0.0, -11.4), -22.0]]:
		var ch_n: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/hall_chest.glb")
		if ch_n != null:
			ch_n.position = chest_spec[0] as Vector3; ch_n.rotation_degrees.y = float(chest_spec[1]); _KeepArch.set_shadows_recursive(ch_n, false); add_child(ch_n)
	for side_prop: Array in [
		["res://assets/models/props/prop_barrel/prop_barrel.gltf", Vector3(-8.8, 0.0, 8.2), 1.15, 25.0],
		["res://assets/models/props/prop_barrel/prop_barrel.gltf", Vector3(-8.0, 0.0, 8.8), 1.05, 80.0],
		["res://assets/models/props/prop_crate/prop_crate.gltf", Vector3(8.5, 0.0, 8.4), 1.18, -18.0]
	]:
		var sp_inst: Node3D = _KeepArch.load_glb_grounded(str(side_prop[0]), float(side_prop[2]), 0.0)
		if sp_inst != null:
			sp_inst.position = side_prop[1] as Vector3; sp_inst.rotation_degrees.y = float(side_prop[3]); _KeepArch.set_shadows_recursive(sp_inst, false); add_child(sp_inst)

	_build_armory_rack(oak_mat, brass_mat, dark_iron_mat)
	_build_archive_lectern()
	_build_vargan_companion(crimson_mat)
	add_child(_KeepArch.make_hall_dust_motes())

	var dawn_fill := DirectionalLight3D.new()
	dawn_fill.light_color = Color(0.76, 0.84, 0.96); dawn_fill.light_energy = 0.64; dawn_fill.shadow_enabled = true
	dawn_fill.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL; dawn_fill.directional_shadow_max_distance = 36.0
	dawn_fill.shadow_bias = 0.03
	_WeatherDirectorScript.apply_soft_shadow_settings(dawn_fill, GameSettings.soft_shadow_mode)
	dawn_fill.rotation_degrees = Vector3(-34.0, -68.0, 0.0); add_child(dawn_fill); _dawn_fill = dawn_fill
	_flush_decor_batches()

	_keep_probes.clear()
	var probe := ReflectionProbe.new(); probe.name = "KeepReflectionProbeHall"; probe.update_mode = ReflectionProbe.UPDATE_ONCE
	probe.interior = true; probe.box_projection = true; probe.position = Vector3(0.0, 5.2, 0.0); probe.size = Vector3(24.0, 11.2, 32.0)
	probe.ambient_mode = ReflectionProbe.AMBIENT_COLOR; probe.ambient_color = Color(0.28, 0.27, 0.29)
	probe.ambient_color_energy = 0.98; probe.intensity = 1.15; add_child(probe); _keep_probes.append(probe)

	var rev_area := Area3D.new(); rev_area.audio_bus_override = true; rev_area.audio_bus_name = &"KeepReverb"
	var rcol := CollisionShape3D.new(); var rbox := BoxShape3D.new(); rbox.size = Vector3(24.0, 11.0, 32.0)
	rcol.shape = rbox; rcol.position = Vector3(0.0, 5.2, 0.0); rev_area.add_child(rcol); add_child(rev_area)

func _build_iron_chandelier(pos: Vector3, _iron_mat: Material, _brass_mat: Material) -> void:
	var ch: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/iron_chandelier.glb")
	if ch != null:
		ch.name = "MedievalChandelier3D"; ch.position = pos; _KeepArch.set_shadows_recursive(ch, false); add_child(ch)
	var cl := OmniLight3D.new(); cl.light_color = Color(1.0, 0.74, 0.38); cl.light_energy = 1.72
	cl.omni_range = 15.0; cl.shadow_enabled = false; cl.position = pos + Vector3(0.0, -3.05, 0.0)
	add_child(cl); _candle_lights.append(cl)

func _build_sculpted_war_table(_oak_mat: Material, brass_mat: Material, _crimson_mat: Material, _stone_mat: Material) -> void:
	var tz: float = -2.2
	var wt_body := StaticBody3D.new(); wt_body.name = "WarTableSolidBody"; wt_body.collision_layer = 1; wt_body.position = Vector3(0.0, 0.54, tz)
	var wt_col := CollisionShape3D.new(); var wt_box := BoxShape3D.new(); wt_box.size = Vector3(4.8, 1.08, 2.7)
	wt_col.shape = wt_box; wt_body.add_child(wt_col); add_child(wt_body)
	var tbl: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/war_table.glb")
	if tbl != null:
		tbl.name = "MedievalWarTable3D"; tbl.position = Vector3(0.0, 0.0, tz); tbl.scale = Vector3(1.0, 0.58, 1.15)
		_KeepArch.set_shadows_recursive(tbl, false); add_child(tbl)
	for lx: float in [-1.75, 1.75]:
		_add_contact_shadow(Vector3(lx, 0.022, tz), Vector2(1.25, 2.65), 0.52)

	var map_slab := MeshInstance3D.new(); map_slab.name = "WarTableParchmentMap3D"
	map_slab.mesh = _KeepArch.build_procedural_slab_mesh(Vector3(3.18, 0.024, 1.74))
	map_slab.material_override = _KeepArch.make_war_table_parchment_material()
	map_slab.position = Vector3(0.0, 1.095, tz); map_slab.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(map_slab)
	_KeepArch.build_war_table_pins_and_seals(self, tz, brass_mat)

	for gpos: Vector3 in [Vector3(-1.45, 1.08, tz + 0.65), Vector3(1.48, 1.08, tz - 0.55), Vector3(1.32, 1.08, tz + 0.72)]:
		var gob: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/goblet.glb")
		if gob != null:
			gob.position = gpos; _KeepArch.set_shadows_recursive(gob, false); add_child(gob)
	for c_spec: Array in [[Vector3(-1.35, 0.0, tz + 1.75), 180.0], [Vector3(1.35, 0.0, tz + 1.75), 180.0], [Vector3(-2.75, 0.0, tz), 90.0], [Vector3(2.75, 0.0, tz), -90.0]]:
		var hc: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/hall_chair.glb")
		if hc != null:
			hc.position = c_spec[0] as Vector3; hc.rotation_degrees.y = float(c_spec[1]); _KeepArch.set_shadows_recursive(hc, false); add_child(hc)
	for cpos: Vector3 in [Vector3(-1.95, 1.08, tz + 0.85), Vector3(1.92, 1.08, tz - 0.82), Vector3(-1.92, 1.08, tz - 0.82)]:
		var candle_prop: Node3D = _KeepArch.load_glb_grounded("res://assets_3d/props/brass_candle_lod.glb", 1.12, 0.004)
		if candle_prop != null:
			candle_prop.position = cpos; _KeepArch.set_shadows_recursive(candle_prop, false); add_child(candle_prop)
		add_child(_make_fire(cpos + Vector3(0.0, 0.36, 0.0), 0.13, 2, false))

	add_child(_make_interact_prop("WarTableInteract", Vector3(0.0, 1.1, tz), Vector3(5.0, 1.8, 3.2), "Command Map — Survey Seven Empires 3D Atlas", func(_p: Node) -> void:
		if phantom_cam != null:
			phantom_cam.call("dive_war_table", Vector3(0.0, 0.0, tz))
		if living_court != null and eldar != null:
			living_court.call("begin_war_table_dive", eldar, Vector3(0.0, 0.0, tz))
		else:
			Events.keep_mode_requested.emit(false)
	))

func _build_roaring_hearth(brass_mat: Material, crimson_mat: Material) -> void:
	var hearth_glb: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/hearth_fireplace.glb")
	if hearth_glb != null:
		hearth_glb.name = "SculptedHearthFireplace3D"; hearth_glb.position = Vector3(0.0, 0.0, -14.15); hearth_glb.scale = Vector3(1.05, 1.05, 0.62)
		_KeepArch.clean_hearth_static_fire_surfaces(hearth_glb); _KeepArch.set_shadows_recursive(hearth_glb, false); add_child(hearth_glb)
	var fire_logs: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/props/camp_fire.glb")
	if fire_logs != null:
		fire_logs.position = Vector3(0.0, 0.05, -14.15); fire_logs.scale = Vector3(1.55, 0.72, 0.95); _KeepArch.set_shadows_recursive(fire_logs, false); add_child(fire_logs)
	for bx: float in [-4.5, 4.5]:
		_add_decor_slab(Vector3(bx, 5.4, -14.92), Vector3(1.2, 3.4, 0.06), crimson_mat)
		_add_decor_slab(Vector3(bx, 7.12, -14.90), Vector3(1.36, 0.10, 0.10), brass_mat)
	var hearth_body := StaticBody3D.new(); hearth_body.name = "HearthFireSolidBody"; hearth_body.collision_layer = 1; hearth_body.position = Vector3(0.0, 1.40, -14.15)
	var hcol := CollisionShape3D.new(); var hbox := BoxShape3D.new(); hbox.size = Vector3(5.4, 2.8, 2.15)
	hcol.shape = hbox; hearth_body.add_child(hcol); add_child(hearth_body)
	add_child(_make_fire(Vector3(0.0, 1.42, -14.05), 1.95, 16, true, 0.85))
	_hearth_light = OmniLight3D.new(); _hearth_light.light_color = Color(1.0, 0.56, 0.22); _hearth_light.light_energy = 4.2
	_hearth_light.omni_range = 18.0; _hearth_light.shadow_enabled = false; _hearth_light.position = Vector3(0.0, 2.0, -13.1); add_child(_hearth_light)

func _build_armory_rack(oak_mat: Material, brass_mat: Material, dark_iron_mat: Material) -> void:
	var ar_body := StaticBody3D.new(); ar_body.name = "ArmoryRackSolidBody"; ar_body.collision_layer = 1; ar_body.position = Vector3(6.25, 1.25, 0.0)
	var ar_col := CollisionShape3D.new(); var ar_box := BoxShape3D.new(); ar_box.size = Vector3(1.85, 2.50, 3.65)
	ar_col.shape = ar_box; ar_body.add_child(ar_col); add_child(ar_body)
	_add_contact_shadow(Vector3(6.2, 0.008, 0.0), Vector2(1.45, 3.45), 0.52)
	_add_decor_slab(Vector3(6.35, 0.08, 0.0), Vector3(0.75, 0.16, 2.65), oak_mat)
	_add_decor_slab(Vector3(6.48, 1.02, -1.18), Vector3(0.14, 1.95, 0.14), oak_mat)
	_add_decor_slab(Vector3(6.48, 1.02, 1.18), Vector3(0.14, 1.95, 0.14), oak_mat)
	_add_decor_slab(Vector3(6.42, 0.88, 0.0), Vector3(0.10, 0.10, 2.48), dark_iron_mat)
	_add_decor_slab(Vector3(6.42, 1.62, 0.0), Vector3(0.12, 0.12, 2.48), brass_mat)
	for at_z: float in [-2.6, 2.6]:
		var armor_glb: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/armor_trophy.glb")
		if armor_glb != null:
			armor_glb.position = Vector3(7.55, 0.0, at_z); armor_glb.rotation_degrees.y = -90.0; _KeepArch.set_shadows_recursive(armor_glb, false); add_child(armor_glb)
	var anvil_glb: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/anvil_prop.glb")
	if anvil_glb != null:
		anvil_glb.position = Vector3(6.55, 0.0, 2.1); anvil_glb.scale = Vector3.ONE * 0.55; _KeepArch.set_shadows_recursive(anvil_glb, false); add_child(anvil_glb)
	for rw: Array in [
		["res://assets/models/weapons/wpn_garamov_longsword.glb", Vector3(6.05, 1.05, -0.78), Vector3(0.0, 90.0, 12.0)],
		["res://assets/models/weapons/wpn_black_banner_halberd.glb", Vector3(6.05, 0.95, 0.0), Vector3(0.0, 90.0, 8.0)],
		["res://assets/models/weapons/wpn_kite_shield.glb", Vector3(5.98, 1.15, 0.82), Vector3(0.0, -90.0, 0.0)],
		["res://assets_3d/keep/sword_of_victory.glb", Vector3(6.22, 0.15, -1.35), Vector3(0.0, -90.0, 0.0)]
	]:
		var w_inst: Node3D = WeaponSocketRig.load_glb_instance(str(rw[0]))
		if w_inst != null:
			w_inst.position = rw[1] as Vector3; w_inst.rotation_degrees = rw[2] as Vector3
			WeaponSocketRig.apply_matte_weapon_materials(w_inst); _KeepArch.set_shadows_recursive(w_inst, false); add_child(w_inst)
	add_child(_make_interact_prop("ArmoryInteract", Vector3(5.25, 1.0, 0.0), Vector3(1.5, 2.2, 3.3), "Swap Weapon at Blackthorne Armory", func(p: Node) -> void:
		if p is EldarController:
			CampaignState.add_chronicle("Eldar Garamov equipped %s from the Blackthorne Armory." % (p as EldarController).cycle_armory_weapon())
	))

func _make_keep_floor_material() -> Material:
	var sh: Shader = load("res://shaders/keep_floor.gdshader") as Shader
	var alb: Texture2D = Vault.load_pbr_tex("slate_floor", "albedo")
	var nrm: Texture2D = Vault.load_pbr_tex("slate_floor", "normal")
	var rgh: Texture2D = Vault.load_pbr_tex("slate_floor", "roughness")
	if sh != null and alb != null and nrm != null and rgh != null:
		var sm := ShaderMaterial.new(); sm.shader = sh
		sm.set_shader_parameter("albedo_tex", alb); sm.set_shader_parameter("normal_tex", nrm); sm.set_shader_parameter("rough_tex", rgh)
		sm.set_shader_parameter("use_pbr_maps", true); sm.set_shader_parameter("tile_scale", 0.34); sm.set_shader_parameter("grout_darken", 0.56)
		return sm
	return Vault.make_pbr_material("slate_floor", Color(0.28, 0.30, 0.34), Vector3(0.32, 0.32, 0.32), true, 0.84, 0.02, 0.95)

func _add_contact_shadow(pos: Vector3, size_xz: Vector2, alpha: float = 0.52) -> void:
	if _contact_shadow_tex == null:
		_contact_shadow_tex = _KeepArch.make_contact_shadow_tex()
	add_child(_KeepArch.make_contact_shadow_node(pos, size_xz, alpha, _contact_shadow_tex))

func _make_fire(pos: Vector3, scale_mult: float, count: int, with_sparks: bool = true, spread_x: float = 0.0) -> Node3D:
	if _fire_flipbook_mat == null:
		_fire_flipbook_mat = _KeepArch.create_fire_flipbook_material()
	if _ember_soft_tex == null:
		_ember_soft_tex = _KeepArch.create_soft_ember_texture()
	return _KeepArch.make_fire_flipbook_assembly(pos, scale_mult, count, _fire_flipbook_mat, _ember_soft_tex, with_sparks, spread_x)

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
		var items: Array = rec["items"] as Array
		if items.is_empty():
			continue
		var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
		for entry: Variant in items:
			var arr: Array = entry as Array
			_KeepArch.append_slab_to_st(st, arr[0] as Transform3D, arr[1] as Vector3)
		var mi := MeshInstance3D.new(); mi.name = "DecorBatch_%d" % int(key)
		mi.mesh = st.commit(); mi.material_override = rec["mat"] as Material
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; mi.gi_mode = GeometryInstance3D.GI_MODE_STATIC
		add_child(mi)
	_decor_batches.clear()

func _make_interact_prop(n: String, pos: Vector3, sz: Vector3, label_text: String, cb: Callable, max_dist: float = 2.75, min_dot: float = 0.78) -> KeepInteractable:
	var body := KeepInteractable.new(); body.name = n; body.position = pos; body.configure(label_text, cb, max_dist, min_dot)
	var col := CollisionShape3D.new(); var b := BoxShape3D.new(); b.size = sz; col.shape = b; body.add_child(col)
	return body

func _build_archive_lectern() -> void:
	var lp := Vector3(-6.0, 0.0, 0.2)
	var lc_body := StaticBody3D.new(); lc_body.name = "ArchiveLecternSolidBody"; lc_body.collision_layer = 1; lc_body.position = lp + Vector3(0.0, 0.65, 0.0)
	var lc_col := CollisionShape3D.new(); var lc_box := BoxShape3D.new(); lc_box.size = Vector3(0.95, 1.3, 0.82)
	lc_col.shape = lc_box; lc_body.add_child(lc_col); add_child(lc_body); _add_contact_shadow(lp, Vector2(1.30, 1.18), 0.52)
	var lect_glb: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/lectern_book.glb")
	if lect_glb != null:
		lect_glb.name = "ArchiveLectern3D"; lect_glb.position = lp; lect_glb.rotation_degrees.y = 90.0; lect_glb.scale = Vector3.ONE * 1.05
		_KeepArch.set_shadows_recursive(lect_glb, false); add_child(lect_glb)
	for bs_z: float in [-2.6, 2.8]:
		var bs_glb: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/bookshelf.glb")
		if bs_glb != null:
			bs_glb.position = Vector3(-8.8, 0.0, bs_z); bs_glb.rotation_degrees.y = 90.0; bs_glb.scale = Vector3(1.0, 1.12, 0.45)
			_KeepArch.set_shadows_recursive(bs_glb, false); add_child(bs_glb)
	add_child(_make_interact_prop("ArchiveLecternInteract", lp + Vector3(0.55, 1.0, 0.0), Vector3(0.95, 1.55, 0.95), "Consult Great Survey Archive (%d Records)" % Vault.story_cards.size(), func(_p: Node) -> void:
		Events.keep_mode_requested.emit(false)
		CampaignState.add_chronicle("Eldar consulted the Great Survey Archive lectern inside Blackthorne Keep.")
		Events.archive_requested.emit()
	, 1.40, 0.78))

func _build_vargan_companion(rug_mat: Material) -> void:
	var home_pos := Vector3(-3.95, 0.0, -4.45)
	var rug_mi := MeshInstance3D.new(); rug_mi.name = "VarganHearthRug3D"; rug_mi.mesh = _KeepArch.build_vargan_hearth_rug_mesh(1.15, 0.95)
	rug_mi.material_override = rug_mat; rug_mi.position = home_pos; rug_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(rug_mi)
	var root := Node3D.new(); root.name = "VarganWolf3D"; root.position = home_pos; root.rotation_degrees.y = 32.0
	add_child(root); _vargan_node = root; _add_contact_shadow(home_pos, Vector2(1.45, 1.55), 0.58)
	var wolf_glb: Node3D = _KeepArch.load_glb_grounded("res://assets/models/characters/char_vargan_wolf.glb", 1.08, 0.0)
	if wolf_glb != null:
		wolf_glb.position = Vector3.ZERO; _KeepArch.set_shadows_recursive(wolf_glb, false); root.add_child(wolf_glb)
	_vargan_solid = StaticBody3D.new(); _vargan_solid.name = "VarganSolidBody"; _vargan_solid.collision_layer = 1; _vargan_solid.position = home_pos + Vector3(0.0, 0.55, 0.0)
	var vc_shape := CollisionShape3D.new(); var vcap := CapsuleShape3D.new(); vcap.radius = 0.52; vcap.height = 1.15
	vc_shape.shape = vcap; _vargan_solid.add_child(vc_shape); add_child(_vargan_solid)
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
			out.append({ "id": npc.character_id, "name": npc.display_name, "title": npc.role_title, "pos": npc.global_position + Vector3(0.0, 2.02, 0.0), "focused": (focused_id == npc.character_id) })
	if _vargan_node != null and is_instance_valid(_vargan_node):
		out.append({ "id": "vargan", "name": "Vargan", "title": "Highland Hound-Wolf", "pos": _vargan_node.global_position + Vector3(0.0, 1.25, 0.0), "focused": (focused_id == "vargan") })
	return out

func get_vargan_aabb_volume() -> float:
	if _vargan_node == null or not is_instance_valid(_vargan_node) or not _vargan_node.is_visible_in_tree():
		return 0.0
	var res: Dictionary = _KeepArch.compute_mesh_aabb(_vargan_node)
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
			if child.has_method("get_interact_label") and str(child.call("get_interact_label")).contains("Eldar Garamov"):
				return true
	return false

func _spawn_eldar_and_court() -> void:
	eldar = EldarController.new(); eldar.name = "EldarGaramov3D"; eldar.position = Vector3(0.0, 0.028, 6.2)
	add_child(eldar); eldar.rig.rotation_degrees.y = 180.0
	var npcs: Array = [
		["aliya_jamiyeva", "Aliya Garamov", "Grand Duchess · First Civil Regent", Vector3(-3.0, 0.0, -3.5), 24.0],
		["cedric_ravenshield", "Cedric Ravenshield", "Black Banner Marshal", Vector3(3.05, 0.0, -4.15), -40.0],
		["kael_draven", "Ser Kael Draven", "Black Banner Officer", Vector3(4.35, 0.0, -4.95), 140.0],
		["korvin_varga", "Korvin Varga", "Deep Reach Master Engineer", Vector3(-3.3, 0.0, -0.4), 48.0],
		["alistair_penrose", "Lord Alistair Penrose", "House Chancellor", Vector3(3.35, 0.0, -0.95), -145.0],
		["odran_voss", "Master Odran Voss", "Master Quartermaster", Vector3(3.35, 0.0, -2.75), -35.0],
		["serella_garamov", "Serella Garamov", "House Advisor", Vector3(-2.65, 0.0, -9.85), 120.0],
		["mistress_elowen", "Mistress Elowen", "Court Officer", Vector3(-1.35, 0.0, -10.55), -60.0],
		["hadrik_stonehand", "Master Hadrik Stonehand", "Master Armorer", Vector3(4.75, 0.0, -1.65), 62.0],
		["togrul_garamov", "Toğrul Garamov", "Personal Champion", Vector3(2.85, 0.0, -7.15), -22.0],
		["roderic_vale", "Lord Roderic Vale", "Banner Cavalry Commander", Vector3(-4.1, 0.0, 2.2), 64.0],
		["garrick_morn", "Lord Garrick Morn", "Banner Provost Marshal", Vector3(4.1, 0.0, 2.2), -64.0],
		["seraphine_ashford", "Dame Seraphine Ashford", "Black Banner Officer", Vector3(-3.75, 0.0, 4.55), 72.0],
		["torren_reed", "Captain Torren Reed", "Banner Scoutmaster", Vector3(3.75, 0.0, 4.55), -72.0],
		["aldwin_crowe", "Ser Aldwin Crowe", "Black Banner Officer", Vector3(8.15, 0.0, 7.65), -84.0],
		["lucien_veyne", "Lord Lucien Veyne", "Senior Officer", Vector3(-4.6, 0.0, -9.4), 28.0],
		["harlan_wycliffe", "Harlan Wycliffe", "Black Banner Officer", Vector3(4.6, 0.0, -9.4), -28.0],
		["edric_stoneward", "Master Edric Stoneward", "Banner Engineering Chief", Vector3(-4.15, 0.0, -6.55), 62.0],
		["tavian_rusk", "Tavian Rusk", "Banner Sergeant Major", Vector3(5.6, 0.0, -3.2), -72.0],
		["edran_thalen", "Master Edran Thalen", "Academy Headmaster", Vector3(-8.4, 0.0, -4.8), 54.0],
		["eveline_rosenthal", "Lady Eveline Rosenthal", "Household Envoy", Vector3(2.4, 0.0, -10.8), -18.0],
		["ysabet_marlowe", "Mistress Ysabet Marlowe", "Court Officer", Vector3(4.2, 0.0, 7.8), -80.0],
		["aveline_dorr", "Aveline Dorr", "Community Advocate", Vector3(-3.0, 0.0, 10.2), 145.0]
	]
	for spec_idx: int in range(npcs.size()):
		var arr: Array = npcs[spec_idx] as Array
		var cid: String = str(arr[0])
		var npc := CourtNPC.new(); npc.name = "NPC_" + cid
		npc.position = arr[3] as Vector3; npc.rotation_degrees.y = float(arr[4]); add_child(npc)
		npc.setup_npc(cid, str(arr[1]), str(arr[2]), Vault.get_character_glb(cid), "", &"none", Color.WHITE, &"sculpted")
		if spec_idx >= 6:
			_KeepArch.set_shadows_recursive(npc, false)
		npc.set_look_target(eldar); _court_npcs.append(npc)

func enter_keep() -> void:
	active = true; visible = true
	_set_keep_particles_emitting(true); _set_keep_collision_enabled(true)
	if phantom_cam != null:
		phantom_cam.call("release_framing")
	eldar.position = Vector3(0.0, 0.028, 6.2); eldar.rig.rotation_degrees.y = 180.0
	if eldar.camera != null:
		eldar.camera.transform = Transform3D.IDENTITY
		eldar.camera.fov = EldarController.BASE_FOV
	eldar.active_control = true; eldar.set_keep_mouse_captured(true); eldar.camera.make_current()
	if living_court != null:
		living_court.call("refresh_skeleton_lod_now", eldar)
	AudioManager.play_mood("court")

func does_eldar_intersect_throne_chair() -> bool:
	if eldar == null or not is_instance_valid(eldar):
		return false
	return Vector2(eldar.position.x, eldar.position.z + 4.45).length() < 1.15

func verify_furniture_blocks_eldar() -> bool:
	if eldar == null or not is_instance_valid(eldar) or not is_inside_tree():
		return false
	var space: PhysicsDirectSpaceState3D = get_world_3d().direct_space_state
	for t_spec: Array in [
		[Vector3(4.5, 0.9, 0.0), Vector3(6.1, 0.9, 0.0), "ArmoryRackSolidBody"],
		[Vector3(0.0, 0.9, -6.2), Vector3(0.0, 0.9, -4.45), "ThroneChairSolidBody"],
		[Vector3(0.0, 0.9, -11.5), Vector3(0.0, 0.9, -14.15), "HearthFireSolidBody"]
	]:
		var h: Dictionary = space.intersect_ray(PhysicsRayQueryParameters3D.create(t_spec[0] as Vector3, t_spec[1] as Vector3, 1, [eldar.get_rid()]))
		if h.is_empty():
			return false
		var col_n: Node = h.get("collider") as Node
		if col_n == null or col_n.name != str(t_spec[2]):
			return false
	return true

func verify_keep_locked_e_target_aliya() -> Dictionary:
	if eldar == null or not is_instance_valid(eldar):
		return { "ok": false, "prompt": "", "opened_id": "" }
	var saved_pos: Vector3 = eldar.position; var saved_yaw: float = eldar._yaw; var saved_pitch: float = eldar._pitch
	eldar.position = Vector3(-3.0, 0.028, -2.05); eldar._yaw = 0.0; eldar._pitch = -0.05
	eldar.yaw_pivot.rotation.y = 0.0; eldar.pitch_pivot.rotation.x = -0.05; eldar._update_interaction_ray()
	var focused_id: String = eldar.get_focused_interactable_id(); var prompt_lbl: String = eldar._locked_prompt_label
	var captured: Array[String] = [""]
	var cb := func(cid: String) -> void: captured[0] = cid
	Events.parley_requested.connect(cb); eldar.trigger_focused_interact(); Events.parley_requested.disconnect(cb)
	if living_court != null:
		living_court.call("end_parley_framing", eldar)
	eldar.position = saved_pos; eldar._yaw = saved_yaw; eldar._pitch = saved_pitch
	eldar.yaw_pivot.rotation.y = saved_yaw; eldar.pitch_pivot.rotation.x = saved_pitch
	return { "ok": (focused_id == "aliya_jamiyeva" and captured[0] == "aliya_jamiyeva"), "prompt": prompt_lbl, "opened_id": captured[0] }

func exit_keep() -> void:
	active = false; visible = false
	_set_keep_particles_emitting(false); _set_keep_collision_enabled(false)
	if phantom_cam != null:
		phantom_cam.call("release_framing")
	if living_court != null:
		living_court.call("reset_on_exit", eldar)
	eldar.active_control = false; eldar.set_keep_mouse_captured(false)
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
