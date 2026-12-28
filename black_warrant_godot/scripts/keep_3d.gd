extends Node3D
## Keep3D — AAA Walkable 3D Blackthorne Keep Great Hall (matching Nano Banana 3 great-hall-interior-aaa-v2.jpg):
## Gothic ribbed stone vaults, cool blue dawn lancet windows + volumetric sunbeams, crimson-and-gold woven carpet runner,
## sculpted Oak War Table with 3D miniature relief map & candlesticks, roaring stone hearth with GPUParticles3D flames,
## crimson House Garamov banners, wrought-iron chandeliers, real 3D Armory Rack, and naturally posed Court Councilors.

var eldar: EldarController
var active: bool = false
var _hearth_light: OmniLight3D
var _sconce_lights: Array[OmniLight3D] = []
var _candle_lights: Array[OmniLight3D] = []
var _court_npcs: Array[CourtNPC] = []
var _vargan_node: Node3D = null
var _flame_tongue_tex: ImageTexture = null
var _ember_soft_tex: GradientTexture2D = null
var _contact_shadow_tex: GradientTexture2D = null
var _decor_batches: Dictionary = {}
var _vargan_greet_timer: float = 0.0
var _npc_head_bones: Array[int] = []
var _npc_head_rests: Array[Quaternion] = []
var _dawn_fill: DirectionalLight3D = null
var _keep_probe: ReflectionProbe = null
var _keep_particles: Array[GPUParticles3D] = []

func _ready() -> void:
	visible = false
	_build_great_hall()
	_spawn_eldar_and_court()
	_collect_keep_particles(self)
	_set_keep_particles_emitting(false)
	_set_keep_collision_enabled(false)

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
	var shadow_tier: int = int(prof.get("shadow_tier", 1))
	var p_ratio: float = clampf(float(prof.get("particle_ratio", 1.0)), 0.30, 1.0)
	if _hearth_light != null:
		# Keep cubemap omni shadows disabled indoors so Keep3D stays < 260 draw calls and 60 FPS!
		_hearth_light.shadow_enabled = false
	if _dawn_fill != null:
		_dawn_fill.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
		_dawn_fill.directional_shadow_max_distance = 36.0
	if _keep_probe != null:
		_keep_probe.enable_shadows = (shadow_tier >= 3)
	for gp: GPUParticles3D in _keep_particles:
		if is_instance_valid(gp):
			gp.amount_ratio = p_ratio

func _build_great_hall() -> void:
	# Genuine CC0 Poly Haven 2K PBR Materials (balanced northern limestone so rear corners & walls never crush to #000000!)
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

	# Solid slate flagstone floor + outer Gothic basalt walls + high vaulted stone ceiling
	_add_static_box("HallFloor", Vector3(0.0, -0.25, 0.0), Vector3(24.0, 0.5, 32.0), floor_mat)
	_add_static_box("NorthWall", Vector3(0.0, 5.5, -15.5), Vector3(24.0, 11.0, 1.0), stone_mat)
	_add_static_box("SouthWall", Vector3(0.0, 5.5, 15.5), Vector3(24.0, 11.0, 1.0), stone_mat)
	_add_static_box("WestWall", Vector3(-11.5, 5.5, 0.0), Vector3(1.0, 11.0, 32.0), stone_mat)
	_add_static_box("EastWall", Vector3(11.5, 5.5, 0.0), Vector3(1.0, 11.0, 32.0), stone_mat)
	_add_static_box("VaultCeiling", Vector3(0.0, 10.8, 0.0), Vector3(25.0, 0.6, 33.0), stone_mat)

	# Woven Crimson-and-Gold Royal Carpet Runner flush on floor (zero Z-fighting, deep velvet + gold borders)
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
	var cpm := BoxMesh.new()
	cpm.size = Vector3(5.4, 0.028, 22.8)
	carpet_mi.mesh = cpm
	carpet_mi.material_override = carpet_mat
	carpet_mi.position = Vector3(0.0, 0.014, -1.5)
	add_child(carpet_mi)

	# 8 Sculpted Gothic Basalt Pillars with Plinths, Capitals, Vaulted Ribbed Arches & Crimson Banners
	for z_p: float in [-10.0, -3.5, 3.5, 10.0]:
		for x_p: float in [-7.2, 7.2]:
			# Octagonal stone column + plinth + capital
			var col_body := StaticBody3D.new()
			col_body.collision_layer = 1
			col_body.position = Vector3(x_p, 5.0, z_p)
			var cshape := CollisionShape3D.new()
			var cbox := BoxShape3D.new()
			cbox.size = Vector3(1.78, 10.0, 1.78) # Matches full stone plinth so SpringArm3D never clips inside columns!
			cshape.shape = cbox
			col_body.add_child(cshape)
			var shaft := MeshInstance3D.new()
			var sm := CylinderMesh.new()
			sm.top_radius = 0.62
			sm.bottom_radius = 0.68
			sm.height = 10.0
			sm.radial_segments = 8
			shaft.mesh = sm
			shaft.material_override = pillar_mat
			shaft.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			col_body.add_child(shaft)
			add_child(col_body)

			_add_decor_box(Vector3(x_p, 0.35, z_p), Vector3(1.65, 0.70, 1.65), pillar_mat)
			_add_decor_box(Vector3(x_p, 9.4, z_p), Vector3(1.75, 0.65, 1.75), pillar_mat)

			# Crimson-and-Gold House Garamov Banner hanging inward from each pillar
			var side_in: float = 0.78 if x_p < 0.0 else -0.78
			_add_decor_box(Vector3(x_p + side_in, 7.65, z_p), Vector3(0.12, 0.10, 1.48), brass_mat)
			_add_decor_box(Vector3(x_p + side_in, 5.75, z_p), Vector3(0.06, 3.7, 1.26), crimson_mat)
			_add_decor_box(Vector3(x_p + side_in, 3.88, z_p), Vector3(0.07, 0.10, 1.28), brass_mat)
			# Gold heraldic emblem center plate
			_add_decor_box(Vector3(x_p + side_in * 1.04, 5.95, z_p), Vector3(0.05, 0.95, 0.62), brass_mat)

			# Artist-sculpted Medieval Wall Torch mounted flush on pillar shaft with crisp tapered flame!
			var torch_x: float = x_p + side_in * 0.94
			var wtorch: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/wall_torch.glb")
			if wtorch != null:
				wtorch.position = Vector3(torch_x, 3.18, z_p + 0.48)
				wtorch.rotation_degrees.y = 90.0 if x_p < 0.0 else -90.0
				_set_shadows_recursive(wtorch, false)
				add_child(wtorch)
			add_child(_make_crisp_flame_assembly(Vector3(torch_x + (0.14 if x_p < 0.0 else -0.14), 3.62, z_p + 0.48), 0.56, 12, false))

		# Sleek Dark-Basalt Overhead Gothic Vault Rib spanning East-West between paired pillars at ceiling height (y=8.4..10.5m, keeping aisles wide open!)
		for arch_seg: int in range(7):
			var frac: float = float(arch_seg) / 6.0
			var ax: float = lerpf(-7.2, 7.2, frac)
			var arch_h: float = 8.4 + sin(frac * PI) * 2.1
			var tilt: float = cos(frac * PI) * 0.42
			_add_decor_box_xform(Transform3D(Basis(Vector3.FORWARD, -tilt), Vector3(ax, arch_h, z_p)), Vector3(2.6, 0.52, 0.62), pillar_mat)

	# Tall Gothic Lancet Windows on West Wall casting cool Nordic blue-silver dawn shafts!
	_build_gothic_dawn_windows(pillar_mat)

	# Two Suspended Artist-Sculpted Medieval Wrought-Iron Chandeliers overhead
	for cz: float in [-6.8, 1.8]:
		_build_iron_chandelier(Vector3(0.0, 10.6, cz), dark_iron_mat, brass_mat)

	# Centerpiece Artist-Sculpted Oak War Table with Ancient Scroll Map, Gilded Goblets & Candlesticks
	_build_sculpted_war_table(oak_mat, brass_mat, crimson_mat, stone_mat)

	# Sovereign Sculpted Throne Chair at the head of the War Table + solid Layer-1 collider (Zero BoxMesh throne!)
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

	# King Erik XIV Gilded Parade Shield Crest mounted proudly above the North Hearth Mantle!
	var crest_sh: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/parade_shield_crest.glb")
	if crest_sh != null:
		crest_sh.name = "SovereignHearthShieldCrest3D"
		crest_sh.position = Vector3(0.0, 4.75, -13.95)
		crest_sh.rotation_degrees = Vector3(0.0, 0.0, 0.0)
		_set_shadows_recursive(crest_sh, false)
		add_child(crest_sh)

	# Sculpted Medieval Wall Shields flanking the Great Hall hearth & armory walls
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

	# Roaring Artist-Sculpted Stone Hearth Fireplace at North End with Campfire Logs & GPUParticles3D Flames
	_build_roaring_hearth(stone_mat, pillar_mat, brass_mat, crimson_mat, oak_mat)

	# Artist-Sculpted Medieval Watch Braziers grounded flush on flagstones with contact shadows & crisp flame cores
	# (Warm lighting consolidated to overhead chandeliers & roaring hearth to keep Forward+ light count <= 6 at 60+ FPS!)
	for sp: Vector3 in [Vector3(-5.8, 0.0, -7.2), Vector3(5.8, 0.0, -7.2), Vector3(-5.8, 0.0, 5.2), Vector3(5.8, 0.0, 5.2)]:
		var brazier: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/watch-brazier-heather.glb")
		if brazier != null:
			brazier.position = sp
			brazier.scale = Vector3.ONE * 0.85
			_set_shadows_recursive(brazier, false)
			add_child(brazier)
		_add_contact_shadow(sp, Vector2(1.25, 1.25), 0.55)
		add_child(_make_crisp_flame_assembly(sp + Vector3(0.0, 1.08, 0.0), 0.78, 12, false))

	# Great Hall Interior Dressing: Sculpted Medieval Benches, Iron-Bound Chests & Supply Barrels/Crates along side aisles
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

	# Balanced cool Nordic blue + warm hearth-bounce corner & outer-colonnade rim fills so perimeter knights NEVER crush to #000000!
	for cf_spec: Array in [
		[Vector3(-8.5, 4.8, -3.5), Color(0.66, 0.80, 0.98), 1.15, 22.0],
		[Vector3(8.5, 4.8, 2.5), Color(0.96, 0.80, 0.58), 1.10, 22.0],
		[Vector3(-6.2, 5.2, 10.2), Color(0.90, 0.78, 0.62), 1.00, 18.0],
		[Vector3(6.2, 5.2, -9.8), Color(0.98, 0.76, 0.48), 1.10, 18.0],
		[Vector3(-9.4, 2.8, 5.8), Color(0.74, 0.82, 0.95), 0.78, 12.0],
		[Vector3(9.4, 2.8, 5.8), Color(0.96, 0.78, 0.54), 0.78, 12.0],
		[Vector3(-4.2, 2.2, -4.6), Color(1.0, 0.74, 0.42), 0.72, 7.5],
		[Vector3(8.2, 3.4, -2.2), Color(0.84, 0.80, 0.72), 0.85, 18.0]
	]:
		var cool_fill := OmniLight3D.new()
		cool_fill.shadow_enabled = false
		cool_fill.light_color = cf_spec[1] as Color
		cool_fill.light_energy = float(cf_spec[2])
		cool_fill.omni_range = float(cf_spec[3])
		cool_fill.position = cf_spec[0] as Vector3
		add_child(cool_fill)

	# Interactive Blackthorne Armory Weapon Rack with real mounted 3D weapons!
	_build_armory_rack(oak_mat, brass_mat, dark_iron_mat)

	# Interactive Great Survey Archive Lectern on West Side (opens 1,025-card Archive!)
	_build_archive_lectern(oak_mat, brass_mat)

	# Vargan — Eldar Garamov's Battle-Scarred Black Highland Wolf seated loyally beside the Hearth!
	_build_vargan_companion()

	# Floating Golden Dust Motes drifting peacefully through the Great Hall dawn light & firelight
	_build_hall_dust_motes()

	# Cool Nordic Dawn Ambient Fill + Restrained Warm Overhead Key (single orthogonal shadow split = <260 draw calls!)
	var dawn_fill := DirectionalLight3D.new()
	dawn_fill.light_color = Color(0.76, 0.84, 0.96)
	dawn_fill.light_energy = 0.62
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

	# Dual Interior Box-Projected ReflectionProbes (North Hearth Warmth + South Nave Cool Dawn) so dark steel & walls never crush to #000!
	for rp_spec: Array in [
		["KeepReflectionProbeNorth", Vector3(0.0, 5.2, -6.5), Vector3(24.0, 11.2, 18.0), Color(0.28, 0.21, 0.16), 1.18],
		["KeepReflectionProbeSouth", Vector3(0.0, 5.2, 6.5), Vector3(24.0, 11.2, 18.0), Color(0.20, 0.24, 0.30), 1.10]
	]:
		var probe := ReflectionProbe.new()
		probe.name = str(rp_spec[0])
		probe.update_mode = ReflectionProbe.UPDATE_ONCE
		probe.interior = true
		probe.box_projection = true
		probe.position = rp_spec[1] as Vector3
		probe.size = rp_spec[2] as Vector3
		probe.ambient_mode = ReflectionProbe.AMBIENT_COLOR
		probe.ambient_color = rp_spec[3] as Color
		probe.ambient_color_energy = 0.85
		probe.intensity = float(rp_spec[4])
		add_child(probe)
		if _keep_probe == null:
			_keep_probe = probe

	# Great Hall Acoustic Reverb Zone (Rule #293)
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
	# Gothic Lancet Windows with recessed stone jambs, diamond leaded mullions & soft cool-gold dawn shafts
	var glass_mat := StandardMaterial3D.new()
	glass_mat.albedo_color = Color(0.46, 0.60, 0.78)
	glass_mat.emission_enabled = true
	glass_mat.emission = Color(0.44, 0.58, 0.76) * 0.72
	glass_mat.roughness = 0.24
	var lead_mat := StandardMaterial3D.new()
	lead_mat.albedo_color = Color(0.14, 0.14, 0.16)
	lead_mat.metallic = 0.65
	lead_mat.roughness = 0.45

	for wz: float in [-6.8, 0.0, 6.8]:
		# Recessed twilight-dawn lancet glass pane + stone arch surround & leaded gothic mullions
		_add_decor_box(Vector3(-10.92, 5.0, wz), Vector3(0.12, 5.2, 2.0), glass_mat)
		_add_decor_box(Vector3(-10.76, 5.0, wz - 1.12), Vector3(0.38, 5.5, 0.28), frame_mat)
		_add_decor_box(Vector3(-10.76, 5.0, wz + 1.12), Vector3(0.38, 5.5, 0.28), frame_mat)
		_add_decor_box(Vector3(-10.76, 7.68, wz), Vector3(0.38, 0.36, 2.52), frame_mat)
		_add_decor_box(Vector3(-10.82, 5.0, wz), Vector3(0.16, 5.3, 0.14), frame_mat)
		_add_decor_box(Vector3(-10.82, 5.0, wz - 0.52), Vector3(0.10, 5.2, 0.06), lead_mat)
		_add_decor_box(Vector3(-10.82, 5.0, wz + 0.52), Vector3(0.10, 5.2, 0.06), lead_mat)
		for my: float in [3.1, 4.1, 5.1, 6.1, 7.0]:
			_add_decor_box(Vector3(-10.82, my, wz), Vector3(0.12, 0.09, 2.08), frame_mat if (my == 4.1 or my == 6.1) else lead_mat)
		_add_decor_box(Vector3(-10.80, 2.35, wz), Vector3(0.36, 0.30, 2.52), frame_mat)

		# Cool Nordic blue-silver dawn spotlight casting natural daylight pools across the flagstones
		var spot := SpotLight3D.new()
		spot.light_color = Color(0.60, 0.78, 1.0)
		spot.light_energy = 3.6
		spot.spot_range = 19.0
		spot.spot_angle = 36.0
		spot.spot_attenuation = 0.85
		spot.position = Vector3(-10.2, 6.2, wz)
		spot.look_at_from_position(Vector3(-10.2, 6.2, wz), Vector3(-1.8, 0.0, wz), Vector3.UP)
		add_child(spot)

		# Softly feathered radial-linear volumetric dawn beam (zero razor-sharp flat blue triangle edges!)
		var shaft := MeshInstance3D.new()
		var sm_q := QuadMesh.new()
		sm_q.size = Vector2(2.6, 8.0)
		shaft.mesh = sm_q
		var b_w: int = 32
		var b_h: int = 64
		var bimg: Image = Image.create(b_w, b_h, false, Image.FORMAT_RGBA8)
		for by: int in range(b_h):
			var vy: float = float(by) / float(b_h - 1)
			var v_fade: float = smoothstep(0.0, 0.22, vy) * smoothstep(1.0, 0.28, vy)
			for bx: int in range(b_w):
				var ux: float = absf((float(bx) / float(b_w - 1)) - 0.5) * 2.0
				var h_fade: float = pow(clampf(1.0 - ux, 0.0, 1.0), 2.2)
				var alpha: float = v_fade * h_fade * 0.055
				bimg.set_pixel(bx, by, Color(0.64, 0.80, 0.98, alpha))
		var btex := ImageTexture.create_from_image(bimg)
		var bmat := StandardMaterial3D.new()
		bmat.albedo_texture = btex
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

func _build_iron_chandelier(pos: Vector3, _iron_mat: Material, _brass_mat: Material) -> void:
	# Artist-sculpted Medieval Iron Chandelier suspended cleanly from vaulted ceiling (Zero Cylinder/Torus/Sphere primitives!)
	var ch: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/iron_chandelier.glb")
	if ch != null:
		ch.name = "MedievalChandelier3D"
		ch.position = pos
		_set_shadows_recursive(ch, false)
		add_child(ch)
	var cl := OmniLight3D.new()
	cl.light_color = Color(1.0, 0.74, 0.38)
	cl.light_energy = 1.85
	cl.omni_range = 19.0
	cl.shadow_enabled = false
	cl.position = pos + Vector3(0.0, -3.05, 0.0)
	add_child(cl)
	_candle_lights.append(cl)

func _build_sculpted_war_table(_oak_mat: Material, _brass_mat: Material, _crimson_mat: Material, _stone_mat: Material) -> void:
	var tz: float = -2.2
	# Solid physics collider matching Artist-Sculpted Medieval Oak War Table (Zero BoxMesh table or cubes!)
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

	# Crisp Illuminated Parchment Realm Map + Antique Brass Tactical Pins atop the War Table (y = 1.095m)
	var map_slab := MeshInstance3D.new()
	map_slab.name = "WarTableParchmentMap3D"
	var mbox := BoxMesh.new()
	mbox.size = Vector3(3.15, 0.025, 1.72)
	map_slab.mesh = mbox
	var map_mat := StandardMaterial3D.new()
	map_mat.albedo_color = Color(0.94, 0.89, 0.78)
	var p_tex: Texture2D = Vault.load_art_texture("assets/maps/world_parchment.png")
	if p_tex == null:
		p_tex = _generate_war_table_parchment_tex()
	map_mat.albedo_texture = p_tex
	map_mat.roughness = 0.88
	map_mat.metallic = 0.02
	map_slab.material_override = map_mat
	map_slab.position = Vector3(0.0, 1.095, tz)
	map_slab.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(map_slab)
	for pin_pt: Vector3 in [Vector3(-0.75, 1.14, tz - 0.28), Vector3(0.05, 1.14, tz + 0.12), Vector3(0.82, 1.14, tz - 0.15), Vector3(-0.22, 1.14, tz + 0.42)]:
		_add_decor_box(pin_pt, Vector3(0.06, 0.11, 0.06), _brass_mat)
	for gpos: Vector3 in [Vector3(-1.45, 1.08, tz + 0.65), Vector3(1.48, 1.08, tz - 0.55), Vector3(1.32, 1.08, tz + 0.72)]:
		var gob: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/goblet.glb")
		if gob != null:
			gob.position = gpos
			_set_shadows_recursive(gob, false)
			add_child(gob)

	# Sculpted Medieval Council Chairs flanking the War Table sides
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

	# Genuine CC0 Poly Haven Brass Candleholders (2.2k-tri normal-mapped LOD -> identical look, 20x fewer tris!)
	for cpos: Vector3 in [Vector3(-1.95, 1.08, tz + 0.85), Vector3(1.92, 1.08, tz - 0.82), Vector3(-1.92, 1.08, tz - 0.82)]:
		var candle_prop: Node3D = _load_glb_grounded("res://assets_3d/props/brass_candle_lod.glb", 1.12, 0.004)
		if candle_prop != null:
			candle_prop.position = cpos
			_set_shadows_recursive(candle_prop, false)
			add_child(candle_prop)
		add_child(_make_flame_orb(cpos + Vector3(0.0, 0.36, 0.0), 0.028))

	# Interactive War-Table Trigger (Return to 3D Continent Atlas)
	var wt_interact := _make_interact_prop("WarTableInteract", Vector3(0.0, 1.1, tz), Vector3(5.0, 1.8, 3.2), "Survey Seven Empires 3D Atlas", func(_p: Node) -> void: Events.keep_mode_requested.emit(false))
	add_child(wt_interact)

func _build_roaring_hearth(_stone_mat: Material, _pillar_mat: Material, brass_mat: Material, crimson_mat: Material, _oak_mat: Material) -> void:
	# Artist-Sculpted Stone Hearth Fireplace at North End (Zero BoxMesh jambs/lintel/chimney or CylinderMesh logs!)
	var hearth_glb: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/hearth_fireplace.glb")
	if hearth_glb != null:
		hearth_glb.name = "SculptedHearthFireplace3D"
		hearth_glb.position = Vector3(0.0, 0.0, -14.15)
		hearth_glb.scale = Vector3(1.05, 1.05, 0.62)
		_set_shadows_recursive(hearth_glb, false)
		add_child(hearth_glb)

	# Artist-sculpted stacked burning firewood bed seated inside hearth mouth
	var fire_logs: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/props/camp_fire.glb")
	if fire_logs != null:
		fire_logs.position = Vector3(0.0, 0.05, -14.15)
		fire_logs.scale = Vector3(1.55, 0.72, 0.95)
		_set_shadows_recursive(fire_logs, false)
		add_child(fire_logs)

	# Flanking crimson wall banners
	for bx: float in [-4.5, 4.5]:
		_add_decor_box(Vector3(bx, 5.4, -14.92), Vector3(1.2, 3.4, 0.06), crimson_mat)
		_add_decor_box(Vector3(bx, 7.12, -14.90), Vector3(1.36, 0.10, 0.10), brass_mat)

	# Solid Hearth Firebox Barrier (Layer 1) so Eldar can NEVER walk into burning oak logs & flames!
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

	# Crisp layered hearth flames & rising embers visible warmly above the sculpted logs
	for hx: float in [-0.78, 0.0, 0.78]:
		add_child(_make_crisp_flame_assembly(Vector3(hx, 0.62, -14.15), 1.65 if is_zero_approx(hx) else 1.30, 24, true))

	_hearth_light = OmniLight3D.new()
	_hearth_light.light_color = Color(1.0, 0.54, 0.20)
	_hearth_light.light_energy = 4.2
	_hearth_light.omni_range = 24.0
	_hearth_light.shadow_enabled = false
	_hearth_light.position = Vector3(0.0, 2.0, -13.1)
	add_child(_hearth_light)

func _build_armory_rack(_oak_mat: Material, _brass_mat: Material, _dark_iron_mat: Material) -> void:
	# Solid collider tightly enveloping Artist-Sculpted Armory Stand & Trophies so Eldar NEVER clips rack bars!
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

	# Grounded Dark-Oak Blackthorne Armory Weapon Rack (replaces cluttered skull/crossed-swords floor diorama completely!)
	_add_decor_box(Vector3(6.35, 0.08, 0.0), Vector3(0.75, 0.16, 2.65), _oak_mat)
	_add_decor_box(Vector3(6.48, 1.02, -1.18), Vector3(0.14, 1.95, 0.14), _oak_mat)
	_add_decor_box(Vector3(6.48, 1.02, 1.18), Vector3(0.14, 1.95, 0.14), _oak_mat)
	_add_decor_box(Vector3(6.42, 0.88, 0.0), Vector3(0.10, 0.10, 2.48), _dark_iron_mat)
	_add_decor_box(Vector3(6.42, 1.62, 0.0), Vector3(0.12, 0.12, 2.48), _brass_mat)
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

	# Mount actual 3D Blackthorne weapons + Sovereign Sword of Victory relic at the Armory Stand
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

	# Interact volume placed cleanly in front of ArmoryRackSolidBody so LOS never occludes Armory swap onto Alistair!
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

func _get_flame_tongue_texture() -> ImageTexture:
	if _flame_tongue_tex != null:
		return _flame_tongue_tex
	var w: int = 32
	var h: int = 48
	var img: Image = Image.create(w, h, false, Image.FORMAT_RGBA8)
	for y: int in range(h):
		var vy: float = float(y) / float(h - 1)
		var taper: float = clampf(sin(pow(vy, 0.72) * PI), 0.0, 1.0)
		var half_w: float = maxf(0.03, taper * 0.40 * (0.35 + 0.65 * vy))
		for x: int in range(w):
			var ux: float = (float(x) / float(w - 1)) - 0.5
			var radial: float = absf(ux) / half_w
			var shape: float = clampf(1.0 - radial * radial, 0.0, 1.0)
			shape *= smoothstep(0.02, 0.22, vy) * smoothstep(1.0, 0.78, vy)
			var core: float = clampf((1.0 - radial * 1.45) * smoothstep(0.35, 0.85, vy), 0.0, 1.0)
			var col := Color(1.0, lerpf(0.36, 0.90, core), lerpf(0.06, 0.42, core), pow(shape, 1.35))
			img.set_pixel(x, y, col)
	_flame_tongue_tex = ImageTexture.create_from_image(img)
	return _flame_tongue_tex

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

func _make_crisp_flame_assembly(pos: Vector3, scale_mult: float, count: int, with_sparks: bool = true) -> Node3D:
	var root := Node3D.new()
	root.position = pos

	var flame := GPUParticles3D.new()
	flame.amount = count
	flame.lifetime = 0.62
	var pmat := ParticleProcessMaterial.new()
	pmat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_RING
	pmat.emission_ring_radius = 0.08 * scale_mult
	pmat.emission_ring_inner_radius = 0.0
	pmat.emission_ring_height = 0.03
	pmat.direction = Vector3(0.0, 1.0, 0.0)
	pmat.spread = 9.0
	pmat.initial_velocity_min = 0.42 * scale_mult
	pmat.initial_velocity_max = 0.95 * scale_mult
	pmat.gravity = Vector3(0.0, 0.35, 0.0)
	pmat.scale_min = 0.55 * scale_mult
	pmat.scale_max = 0.95 * scale_mult
	var sc_curve := Curve.new()
	sc_curve.add_point(Vector2(0.0, 0.78))
	sc_curve.add_point(Vector2(0.35, 1.0))
	sc_curve.add_point(Vector2(1.0, 0.18))
	var sc_tex := CurveTexture.new()
	sc_tex.curve = sc_curve
	pmat.scale_curve = sc_tex
	var cgrad := Gradient.new()
	cgrad.offsets = PackedFloat32Array([0.0, 0.44, 0.82, 1.0])
	cgrad.colors = PackedColorArray([
		Color(1.0, 0.84, 0.40, 0.78),
		Color(0.96, 0.40, 0.08, 0.56),
		Color(0.55, 0.12, 0.02, 0.22),
		Color(0.18, 0.04, 0.01, 0.0)
	])
	var cramp := GradientTexture1D.new()
	cramp.gradient = cgrad
	pmat.color_ramp = cramp
	flame.process_material = pmat

	var q := QuadMesh.new()
	q.size = Vector2(0.18, 0.42)
	var qmat := StandardMaterial3D.new()
	qmat.albedo_texture = _get_flame_tongue_texture()
	qmat.vertex_color_use_as_albedo = true
	qmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	qmat.blend_mode = BaseMaterial3D.BLEND_MODE_MIX
	qmat.billboard_mode = BaseMaterial3D.BILLBOARD_FIXED_Y
	qmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	qmat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	q.material = qmat
	flame.draw_pass_1 = q
	root.add_child(flame)

	if with_sparks:
		var sparks := GPUParticles3D.new()
		sparks.amount = maxi(8, count / 2)
		sparks.lifetime = 1.25
		var smat := ParticleProcessMaterial.new()
		smat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
		smat.emission_sphere_radius = 0.09 * scale_mult
		smat.direction = Vector3(0.0, 1.0, 0.0)
		smat.spread = 22.0
		smat.initial_velocity_min = 0.65 * scale_mult
		smat.initial_velocity_max = 1.35 * scale_mult
		smat.gravity = Vector3(0.04, 0.15, 0.02)
		var egrad := Gradient.new()
		egrad.offsets = PackedFloat32Array([0.0, 0.55, 1.0])
		egrad.colors = PackedColorArray([
			Color(1.0, 0.80, 0.32, 0.92),
			Color(1.0, 0.38, 0.06, 0.65),
			Color(0.50, 0.10, 0.02, 0.0)
		])
		var eramp := GradientTexture1D.new()
		eramp.gradient = egrad
		smat.color_ramp = eramp
		sparks.process_material = smat

		var eq := QuadMesh.new()
		eq.size = Vector2(0.024, 0.024)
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

func _make_flame_orb(pos: Vector3, rad: float) -> MeshInstance3D:
	# Restrained tiny teardrop candle flame (never blown-out white spheres under ACES)
	var mi := MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = rad * 0.72
	sm.height = rad * 2.6
	mi.mesh = sm
	var fm := StandardMaterial3D.new()
	fm.albedo_color = Color(1.0, 0.78, 0.36)
	fm.emission_enabled = true
	fm.emission = Color(1.0, 0.54, 0.14) * 1.85
	mi.material_override = fm
	mi.position = pos
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return mi

func _set_shadows_recursive(node: Node, enabled: bool) -> void:
	if node is MeshInstance3D:
		(node as MeshInstance3D).cast_shadow = (
			GeometryInstance3D.SHADOW_CASTING_SETTING_ON if enabled
			else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		)
	for c: Node in node.get_children():
		_set_shadows_recursive(c, enabled)

func _add_decor_box(pos: Vector3, sz: Vector3, mat: Material) -> void:
	_add_decor_box_xform(Transform3D(Basis.IDENTITY, pos), sz, mat)

func _add_decor_box_xform(xf: Transform3D, sz: Vector3, mat: Material) -> void:
	# Batch decorative hall geometry per material so 140+ boxes & vault ribs collapse into ~6 GPU draw calls!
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
			var xf: Transform3D = arr[0] as Transform3D
			var sz: Vector3 = arr[1] as Vector3
			var bm := BoxMesh.new()
			bm.size = sz
			st.append_from(bm, 0, xf)
		var mi := MeshInstance3D.new()
		mi.name = "DecorBatch_%d" % int(key)
		mi.mesh = st.commit()
		mi.material_override = mat
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(mi)
	_decor_batches.clear()

func _add_static_box(n: String, pos: Vector3, sz: Vector3, mat: Material) -> void:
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
	var bm := BoxMesh.new()
	bm.size = sz
	mi.mesh = bm
	mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	body.add_child(mi)
	add_child(body)

func _make_interact_prop(n: String, pos: Vector3, sz: Vector3, label_text: String, cb: Callable) -> KeepInteractable:
	var body := KeepInteractable.new()
	body.name = n
	body.position = pos
	body.configure(label_text, cb)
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

	# Artist-Sculpted Archive Book Stand & Backing Scholarly Bookshelves!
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

	var lect_interact := _make_interact_prop("ArchiveLecternInteract", lp + Vector3(0.55, 1.0, 0.0), Vector3(0.95, 1.55, 0.95), "Consult Great Survey Archive (%d Records)" % Vault.story_cards.size(), func(_p: Node) -> void:
		Events.keep_mode_requested.emit(false)
		CampaignState.add_chronicle("Eldar consulted the Great Survey Archive lectern inside Blackthorne Keep.")
		Events.archive_requested.emit()
	)
	add_child(lect_interact)

func _generate_war_table_parchment_tex() -> ImageTexture:
	var w: int = 512
	var h: int = 256
	var img: Image = Image.create(w, h, false, Image.FORMAT_RGBA8)
	for y: int in range(h):
		var v: float = float(y) / float(h - 1)
		for x: int in range(w):
			var u: float = float(x) / float(w - 1)
			var edge: float = minf(minf(u, 1.0 - u), minf(v, 1.0 - v))
			var vellum := Color(0.84, 0.76, 0.60, 1.0)
			if edge < 0.045:
				vellum = Color(0.46, 0.34, 0.18, 1.0)
			elif edge < 0.06:
				vellum = Color(0.24, 0.17, 0.10, 1.0)
			else:
				var coast: float = 0.24 + 0.08 * sin(u * 14.0) + 0.04 * cos(u * 29.0)
				if v < coast:
					vellum = Color(0.64, 0.68, 0.66, 1.0)
				else:
					var grain: float = sin(u * 62.0) * cos(v * 48.0) * 0.03
					vellum = Color(0.83 + grain, 0.75 + grain, 0.59 + grain, 1.0)
					# Ink frontier borders & road corridors
					if absf(v - coast) < 0.012:
						vellum = Color(0.26, 0.20, 0.14, 1.0)
					elif absf((v - 0.55) - sin(u * 9.0) * 0.12) < 0.008:
						vellum = Color(0.58, 0.18, 0.14, 1.0)
					elif absf(u - 0.48) < 0.006 and v > 0.26 and v < 0.85:
						vellum = Color(0.32, 0.24, 0.16, 1.0)
			img.set_pixel(x, y, vellum)
	return ImageTexture.create_from_image(img)

func _hide_surface_by_keyword(node: Node, kw: String) -> void:
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		if mi.mesh != null:
			for s_i: int in range(mi.mesh.get_surface_count()):
				var mat: Material = mi.get_active_material(s_i)
				if mat != null and mat.resource_name.to_lower().contains(kw):
					var hide_m := StandardMaterial3D.new()
					hide_m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
					hide_m.albedo_color = Color(0.0, 0.0, 0.0, 0.0)
					mi.set_surface_override_material(s_i, hide_m)
	for c: Node in node.get_children():
		_hide_surface_by_keyword(c, kw)

func _build_vargan_companion() -> void:
	# Real sculpted Highland Wolf GLB resting visibly in clear foreground sightline beside the War Table & hearth glow!
	var root := Node3D.new()
	root.name = "VarganWolf3D"
	root.position = Vector3(-4.15, 0.0, -4.4)
	root.rotation_degrees.y = 32.0
	add_child(root)
	_vargan_node = root
	_add_contact_shadow(root.position, Vector2(1.45, 1.55), 0.62)

	var wolf_glb: Node3D = _load_glb_grounded("res://assets/models/characters/char_vargan_wolf.glb", 1.08, 0.0)
	if wolf_glb != null:
		wolf_glb.position = Vector3.ZERO
		# Calibrate Vargan's fur material so highland wolf reads cleanly in warm hearth firelight (never a pitch-black silhouette)
		_tint_node_materials(wolf_glb, Color(0.42, 0.40, 0.39), 0.78)
		_set_shadows_recursive(wolf_glb, false)
		root.add_child(wolf_glb)

	var v_col := StaticBody3D.new()
	v_col.name = "VarganSolidBody"
	v_col.collision_layer = 1
	v_col.position = root.position + Vector3(0.0, 0.55, 0.0)
	var vc_shape := CollisionShape3D.new()
	var vcap := CapsuleShape3D.new()
	vcap.radius = 0.52
	vcap.height = 1.15
	vc_shape.shape = vcap
	v_col.add_child(vc_shape)
	add_child(v_col)

	var v_interact := _make_interact_prop("VarganInteract", root.position + Vector3(0.0, 0.65, 0.0), Vector3(1.8, 1.5, 1.8), "Greet Vargan (Highland Hound-Wolf)", func(_p: Node) -> void:
		_vargan_greet_timer = 1.8
		CampaignState.add_chronicle("Vargan lets out a low loyal rumble and leans his scarred shoulder against Eldar Garamov's gauntlet beside the hearth.")
		AudioManager.play_sfx("war-horn")
	)
	add_child(v_interact)

func get_projected_nameplates() -> Array[Dictionary]:
	## Returns world-space anchors for clean 2D screen-projected badges (synced with Eldar's active look-ray target!).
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

func _tint_node_materials(node: Node, tint: Color, rough_min: float = 0.86) -> void:
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		if mi.mesh != null:
			for s_i: int in range(mi.mesh.get_surface_count()):
				var smat: Material = mi.get_active_material(s_i)
				if smat is BaseMaterial3D:
					var bm: BaseMaterial3D = smat.duplicate() as BaseMaterial3D
					bm.albedo_color = tint
					bm.roughness = maxf(bm.roughness, rough_min)
					bm.metallic = minf(bm.metallic, 0.08)
					mi.set_surface_override_material(s_i, bm)
	for c: Node in node.get_children():
		_tint_node_materials(c, tint, rough_min)

func get_courtier_max_arm_angle_deg() -> float:
	var worst: float = 0.0
	for npc: CourtNPC in _court_npcs:
		if is_instance_valid(npc) and npc.rig != null and npc.character_id != "cedric_ravenshield":
			worst = maxf(worst, npc.rig.get_upper_arm_angle_from_vertical_deg())
	return worst

func has_any_circular_base_stands() -> bool:
	## QA Assertion: zero raised CylinderMesh action-figure stands beneath Vargan or any CourtNPC!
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
	## QA Assertion: Eldar Garamov is NEVER registered as a Layer-6 Keep interactable!
	for child: Node in get_children():
		if child is StaticBody3D and ((child as StaticBody3D).collision_layer & (1 << 5)) != 0:
			if child is CourtNPC and (child as CourtNPC).character_id == "eldar_garamov":
				return true
			if child.has_method("get_interact_label"):
				if str(child.call("get_interact_label")).contains("Eldar Garamov"):
					return true
	return false

func _build_hall_dust_motes() -> void:
	# Subtle low-alpha dust motes restricted strictly inside the West lancet window sunbeams (no indoor snow specks)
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

	# Full Canonical Blackthorne Royal Court, Academy, Engineering & Black Banner Assembly distributed across functional hall zones (>=2.2m spacing!)
	var npcs: Array = [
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
		["lucien_veyne", "Lord Lucien Veyne", "Senior Officer", Vector3(-4.6, 0.0, -9.4), 28.0, Vault.get_character_glb("lucien_veyne"), "", &"none", Color.WHITE, &"sculpted"],
		["harlan_wycliffe", "Harlan Wycliffe", "Black Banner Officer", Vector3(4.6, 0.0, -9.4), -28.0, Vault.get_character_glb("harlan_wycliffe"), "", &"none", Color.WHITE, &"sculpted"],
		["edric_stoneward", "Master Edric Stoneward", "Banner Engineering Chief", Vector3(-6.2, 0.0, -3.2), 72.0, Vault.get_character_glb("edric_stoneward"), "", &"none", Color.WHITE, &"sculpted"],
		["tavian_rusk", "Tavian Rusk", "Banner Sergeant Major", Vector3(5.6, 0.0, -3.2), -72.0, Vault.get_character_glb("tavian_rusk"), "", &"none", Color.WHITE, &"sculpted"],
		# Academy Headmaster, Master Armorer, Quartermaster & Household Envoys in dedicated alcoves (Eveline clear of Armory!)
		["edran_thalen", "Master Edran Thalen", "Academy Headmaster", Vector3(-8.4, 0.0, -4.8), 54.0, Vault.get_character_glb("edran_thalen"), "", &"none", Color.WHITE, &"sculpted"],
		["hadrik_stonehand", "Master Hadrik Stonehand", "Master Armorer", Vector3(7.4, 0.0, -5.6), -54.0, Vault.get_character_glb("hadrik_stonehand"), "", &"none", Color.WHITE, &"sculpted"],
		["odran_voss", "Master Odran Voss", "Master Quartermaster", Vector3(-8.2, 0.0, 1.4), 78.0, Vault.get_character_glb("odran_voss"), "", &"none", Color.WHITE, &"sculpted"],
		["eveline_rosenthal", "Lady Eveline Rosenthal", "Household Envoy", Vector3(2.4, 0.0, -10.8), -18.0, Vault.get_character_glb("eveline_rosenthal"), "", &"none", Color.WHITE, &"sculpted"],
		["mistress_elowen", "Mistress Elowen", "Court Officer", Vector3(-7.8, 0.0, 2.8), 80.0, Vault.get_character_glb("mistress_elowen"), "", &"none", Color.WHITE, &"sculpted"],
		["ysabet_marlowe", "Mistress Ysabet Marlowe", "Court Officer", Vector3(7.4, 0.0, 4.6), -80.0, Vault.get_character_glb("ysabet_marlowe"), "", &"none", Color.WHITE, &"sculpted"],
		["aveline_dorr", "Aveline Dorr", "Community Advocate", Vector3(-3.0, 0.0, 10.2), 145.0, Vault.get_character_glb("aveline_dorr"), "", &"none", Color.WHITE, &"sculpted"]
	]
	_npc_head_bones.clear()
	_npc_head_rests.clear()
	for spec_idx: int in range(npcs.size()):
		var arr: Array = npcs[spec_idx] as Array
		var npc := CourtNPC.new()
		npc.name = "NPC_" + str(arr[0])
		npc.position = arr[3] as Vector3
		npc.rotation_degrees.y = float(arr[4])
		add_child(npc)
		npc.setup_npc(str(arr[0]), str(arr[1]), str(arr[2]), str(arr[5]), str(arr[6]), arr[7] as StringName, arr[8] as Color, arr[9] as StringName)
		# Keep shadow casting only on Eldar + Inner Council (6); outer hall figures use flush contact shadows for locked 60-120 FPS!
		if spec_idx >= 6:
			_set_shadows_recursive(npc, false)
		npc.set_look_target(eldar)
		_court_npcs.append(npc)
		var h_idx: int = -1
		var h_rest: Quaternion = Quaternion.IDENTITY
		if npc.rig != null and npc.rig.skeleton != null:
			h_idx = npc.rig.skeleton.find_bone("head")
			if h_idx >= 0:
				h_rest = npc.rig.skeleton.get_bone_rest(h_idx).basis.get_rotation_quaternion()
		_npc_head_bones.append(h_idx)
		_npc_head_rests.append(h_rest)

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
	AudioManager.play_mood("court")

func does_eldar_intersect_throne_chair() -> bool:
	if eldar == null or not is_instance_valid(eldar):
		return false
	var chair_pos := Vector3(0.0, 0.0, -4.45)
	var d_xz: float = Vector2(eldar.position.x - chair_pos.x, eldar.position.z - chair_pos.z).length()
	return d_xz < 1.15

func verify_furniture_blocks_eldar() -> bool:
	## QA Assertion: PhysicsShape/Motion test confirms ArmoryRackSolidBody, ThroneChairSolidBody & HearthFireSolidBody physically block Eldar!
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
	## QA Assertion: standing near Aliya facing her locks prompt to Aliya Jamiyeva, and pressing [E] emits 'aliya_jamiyeva' (NEVER 'korvin_varga'!).
	if eldar == null or not is_instance_valid(eldar):
		return { "ok": false, "prompt": "", "opened_id": "" }
	var saved_pos: Vector3 = eldar.position
	var saved_yaw: float = eldar._yaw
	var saved_pitch: float = eldar._pitch
	# Position Eldar south of Aliya (-3.0, 0, -3.5) facing due North (-Z, yaw=0) right at Aliya!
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

func _process(_delta: float) -> void:
	if not active:
		return
	var t: float = Time.get_ticks_msec() * 0.001
	if _hearth_light != null:
		_hearth_light.light_energy = 4.2 + sin(t * 7.2) * 0.36 + sin(t * 13.4) * 0.14
	for i: int in range(_sconce_lights.size()):
		_sconce_lights[i].light_energy = 1.35 + sin(t * 5.6 + float(i) * 1.4) * 0.14
	for j: int in range(_candle_lights.size()):
		_candle_lights[j].light_energy = 0.72 + sin(t * 8.4 + float(j) * 2.1) * 0.09
	if _vargan_node != null:
		var perk: float = 0.045 * sin(_vargan_greet_timer * 7.5) if _vargan_greet_timer > 0.0 else 0.0
		_vargan_greet_timer = maxf(0.0, _vargan_greet_timer - 0.016)
		_vargan_node.scale.y = 1.0 + sin(t * 1.8) * 0.024 + absf(perk)
		_vargan_node.rotation.z = sin(t * 0.9) * 0.014
		if eldar != null and is_instance_valid(eldar):
			var to_eldar: Vector3 = eldar.global_position - _vargan_node.global_position
			to_eldar.y = 0.0
			var desired_yaw: float = atan2(to_eldar.x, to_eldar.z) if (to_eldar.length() < 5.5 or _vargan_greet_timer > 0.0) else deg_to_rad(32.0)
			_vargan_node.rotation.y = lerp_angle(_vargan_node.rotation.y, desired_yaw, 0.08)
