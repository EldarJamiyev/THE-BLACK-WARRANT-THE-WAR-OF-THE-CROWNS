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
var _contact_shadow_tex: GradientTexture2D = null
var _npc_head_bones: Array[int] = []
var _npc_head_rests: Array[Quaternion] = []

func _ready() -> void:
	visible = false
	_build_great_hall()
	_spawn_eldar_and_court()

func _build_great_hall() -> void:
	# Genuine CC0 Poly Haven 2K PBR Materials (Albedo + OpenGL Normal + Roughness — Fixes #65, #66, #68)
	var stone_mat: StandardMaterial3D = Vault.make_pbr_material("castle_stone", Color(0.42, 0.43, 0.46), Vector3(0.28, 0.28, 0.28), true, 0.90, 0.02, 1.15)
	var pillar_mat: StandardMaterial3D = Vault.make_pbr_material("granite_cliff", Color(0.44, 0.46, 0.50), Vector3(0.36, 0.36, 0.36), true, 0.86, 0.02, 1.05)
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
			cbox.size = Vector3(1.3, 10.0, 1.3)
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

			# Wall-mounted Iron Torch Sconce flush on pillar shaft with crisp tapered flame (zero blown-out spheres)
			var bracket_x: float = x_p + side_in * 0.86
			var torch_x: float = x_p + side_in * 1.04
			_add_decor_box(Vector3(bracket_x, 3.05, z_p + 0.55), Vector3(0.30, 0.08, 0.08), dark_iron_mat)
			_add_decor_box(Vector3(torch_x, 3.16, z_p + 0.55), Vector3(0.11, 0.54, 0.11), dark_iron_mat)
			_add_decor_box(Vector3(torch_x, 3.44, z_p + 0.55), Vector3(0.18, 0.07, 0.18), dark_iron_mat)
			add_child(_make_crisp_flame_assembly(Vector3(torch_x, 3.50, z_p + 0.55), 0.56, 14, true))

		# Gothic Pointed Vault Arch spanning East-West between paired pillars
		for arch_seg: int in range(7):
			var frac: float = float(arch_seg) / 6.0
			var ax: float = lerpf(-7.2, 7.2, frac)
			var arch_h: float = 8.4 + sin(frac * PI) * 2.1
			var tilt: float = cos(frac * PI) * 0.42
			var rib := MeshInstance3D.new()
			var rbm := BoxMesh.new()
			rbm.size = Vector3(2.6, 0.58, 0.68)
			rib.mesh = rbm
			rib.material_override = pillar_mat
			rib.position = Vector3(ax, arch_h, z_p)
			rib.rotation.z = tilt
			add_child(rib)

	# Tall Gothic Lancet Windows on West Wall casting cool Nordic blue-silver dawn shafts!
	_build_gothic_dawn_windows(pillar_mat)

	# Two Suspended Wrought-Iron Wheel Chandeliers overhead
	for cz: float in [-6.8, 1.8]:
		_build_iron_chandelier(Vector3(0.0, 7.4, cz), dark_iron_mat, brass_mat)

	# Centerpiece Carved Oak War Table with 3D Miniature Garamov Topographic Relief & Candlesticks
	_build_sculpted_war_table(oak_mat, brass_mat, crimson_mat, stone_mat)

	# Sovereign High-Backed Carved Oak & Brass Chair at the head of the War Table
	_add_decor_box(Vector3(0.0, 0.52, -4.45), Vector3(0.95, 0.14, 0.85), oak_mat)
	_add_decor_box(Vector3(0.0, 1.38, -4.82), Vector3(0.96, 1.75, 0.14), oak_mat)
	_add_decor_box(Vector3(0.0, 1.42, -4.74), Vector3(0.76, 1.45, 0.06), crimson_mat)
	_add_decor_box(Vector3(0.0, 2.30, -4.82), Vector3(1.04, 0.12, 0.18), brass_mat)
	for arm_x: float in [-0.46, 0.46]:
		_add_decor_box(Vector3(arm_x, 0.84, -4.45), Vector3(0.12, 0.10, 0.88), oak_mat)
		_add_decor_box(Vector3(arm_x, 0.44, -4.08), Vector3(0.12, 0.86, 0.12), oak_mat)

	# Roaring Sculpted Stone Hearth Fireplace at North End with Logs & GPUParticles3D Flames
	_build_roaring_hearth(stone_mat, pillar_mat, brass_mat, crimson_mat, oak_mat)

	# Real 8K Watch Braziers normalized flush on flagstones with contact shadows & crisp flame cores
	for sp: Vector3 in [Vector3(-5.8, 0.0, -7.2), Vector3(5.8, 0.0, -7.2), Vector3(-5.8, 0.0, 5.2), Vector3(5.8, 0.0, 5.2)]:
		var brazier: Node3D = _load_glb_grounded("res://assets_3d/watch-brazier-heather.glb", 0.52, 0.01)
		if brazier != null:
			brazier.position = sp
			add_child(brazier)
		_add_contact_shadow(sp, Vector2(1.25, 1.25), 0.55)
		add_child(_make_crisp_flame_assembly(sp + Vector3(0.0, 1.12, 0.0), 0.72, 18, true))
		var l := OmniLight3D.new()
		l.light_color = Color(1.0, 0.62, 0.26)
		l.light_energy = 1.35
		l.omni_range = 12.5
		l.position = sp + Vector3(0.0, 1.95, 0.0)
		add_child(l)
		_sconce_lights.append(l)

	# Low-energy cool Nordic blue corner fill lights contrasting warm hearth firelight (Fix #54)
	for cf_pos: Vector3 in [Vector3(-8.5, 4.2, -9.5), Vector3(8.5, 4.2, -9.5), Vector3(-8.5, 4.2, 7.5), Vector3(8.5, 4.2, 7.5)]:
		var cool_fill := OmniLight3D.new()
		cool_fill.light_color = Color(0.54, 0.72, 0.96)
		cool_fill.light_energy = 0.42
		cool_fill.omni_range = 14.0
		cool_fill.position = cf_pos
		add_child(cool_fill)

	# Interactive Blackthorne Armory Weapon Rack with real mounted 3D weapons!
	_build_armory_rack(oak_mat, brass_mat, dark_iron_mat)

	# Interactive Great Survey Archive Lectern on West Side (opens 1,025-card Archive!)
	_build_archive_lectern(oak_mat, brass_mat)

	# Vargan — Eldar Garamov's Battle-Scarred Black Highland Wolf seated loyally beside the Hearth!
	_build_vargan_companion()

	# Floating Golden Dust Motes drifting peacefully through the Great Hall dawn light & firelight
	_build_hall_dust_motes()

	# Cool Nordic Dawn Ambient Fill + Restrained Warm Overhead Key (ACES Filmic, zero clipped specular whites)
	var dawn_fill := DirectionalLight3D.new()
	dawn_fill.light_color = Color(0.62, 0.76, 0.95)
	dawn_fill.light_energy = 0.34
	dawn_fill.shadow_enabled = true
	dawn_fill.shadow_bias = 0.03
	dawn_fill.shadow_normal_bias = 1.5
	dawn_fill.shadow_blur = 2.0
	dawn_fill.rotation_degrees = Vector3(-34.0, -68.0, 0.0)
	add_child(dawn_fill)

	var table_fill := OmniLight3D.new()
	table_fill.light_color = Color(1.0, 0.82, 0.60)
	table_fill.light_energy = 1.35
	table_fill.omni_range = 14.0
	table_fill.position = Vector3(0.0, 4.6, 1.5)
	add_child(table_fill)

	# Box-Projected ReflectionProbe for realistic dark steel & hammered brass sheen (Rule #182)
	var probe := ReflectionProbe.new()
	probe.box_projection = true
	probe.size = Vector3(24.0, 11.0, 32.0)
	probe.position = Vector3(0.0, 5.2, 0.0)
	probe.intensity = 0.82
	add_child(probe)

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
	var glass_mat := StandardMaterial3D.new()
	glass_mat.albedo_color = Color(0.42, 0.56, 0.76)
	glass_mat.emission_enabled = true
	glass_mat.emission = Color(0.36, 0.52, 0.74) * 0.62
	glass_mat.roughness = 0.28

	for wz: float in [-6.8, 0.0, 6.8]:
		# Restrained twilight-dawn lancet glass pane recessed in West wall (no clipped white bloom)
		_add_decor_box(Vector3(-10.92, 5.0, wz), Vector3(0.12, 5.2, 2.0), glass_mat)
		# Gothic stone mullions & tracery bars
		_add_decor_box(Vector3(-10.82, 5.0, wz), Vector3(0.14, 5.3, 0.14), frame_mat)
		_add_decor_box(Vector3(-10.82, 5.4, wz), Vector3(0.14, 0.14, 2.1), frame_mat)
		_add_decor_box(Vector3(-10.82, 3.4, wz), Vector3(0.14, 0.14, 2.1), frame_mat)
		_add_decor_box(Vector3(-10.82, 2.35, wz), Vector3(0.32, 0.28, 2.4), frame_mat)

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

func _build_iron_chandelier(pos: Vector3, iron_mat: Material, brass_mat: Material) -> void:
	var root := Node3D.new()
	root.position = pos
	add_child(root)

	# Suspension chain to vault
	var chain := MeshInstance3D.new()
	var cm := CylinderMesh.new()
	cm.top_radius = 0.04
	cm.bottom_radius = 0.04
	cm.height = 3.2
	chain.mesh = cm
	chain.material_override = iron_mat
	chain.position.y = 1.6
	root.add_child(chain)

	# Wrought-iron wheel ring
	var ring := MeshInstance3D.new()
	var tm := TorusMesh.new()
	tm.inner_radius = 1.25
	tm.outer_radius = 1.42
	ring.mesh = tm
	ring.material_override = iron_mat
	root.add_child(ring)

	# 8 candles around the wheel
	for i: int in range(8):
		var ang: float = float(i) * TAU / 8.0
		var cp := Vector3(cos(ang) * 1.34, 0.18, sin(ang) * 1.34)
		var cup := MeshInstance3D.new()
		var cupm := CylinderMesh.new()
		cupm.top_radius = 0.07
		cupm.bottom_radius = 0.05
		cupm.height = 0.24
		cup.mesh = cupm
		cup.material_override = brass_mat
		cup.position = cp
		root.add_child(cup)
		root.add_child(_make_flame_orb(cp + Vector3(0.0, 0.20, 0.0), 0.075))

func _build_sculpted_war_table(oak_mat: Material, brass_mat: Material, crimson_mat: Material, stone_mat: Material) -> void:
	var tz: float = -2.2
	# Heavy carved oak trestle table top + beveled brass trim + twin sculpted trestle legs
	_add_static_box("WarTableTop", Vector3(0.0, 1.04, tz), Vector3(4.8, 0.16, 2.8), oak_mat)
	_add_decor_box(Vector3(0.0, 1.04, tz), Vector3(4.88, 0.06, 2.88), brass_mat)
	for lx: float in [-1.75, 1.75]:
		_add_static_box("WarTableLeg", Vector3(lx, 0.50, tz), Vector3(0.42, 1.0, 1.9), oak_mat)
		_add_decor_box(Vector3(lx, 0.12, tz), Vector3(0.68, 0.24, 2.35), oak_mat)
		_add_contact_shadow(Vector3(lx, 0.022, tz), Vector2(1.25, 2.85), 0.52)
	_add_decor_box(Vector3(0.0, 0.34, tz), Vector3(3.6, 0.18, 0.26), oak_mat)

	# Illuminated Vellum Map Sheet pinned with brass corners
	var vmat := StandardMaterial3D.new()
	vmat.albedo_color = Color(0.84, 0.77, 0.62)
	vmat.roughness = 0.82
	_add_decor_box(Vector3(-0.2, 1.135, tz), Vector3(3.5, 0.025, 2.15), vmat)

	# Carved 3D Miniature Mountain & Keep Relief Diorama on the War Table!
	var relief_peaks: Array = [
		[Vector3(-0.85, 1.24, tz - 0.35), 0.38, 0.24],
		[Vector3(-0.25, 1.28, tz - 0.45), 0.45, 0.30],
		[Vector3(0.42, 1.23, tz - 0.32), 0.34, 0.22],
		[Vector3(-0.48, 1.21, tz + 0.12), 0.28, 0.18]
	]
	for rp: Variant in relief_peaks:
		var a: Array = rp as Array
		var pk := MeshInstance3D.new()
		var pm := CylinderMesh.new()
		pm.top_radius = 0.03
		pm.bottom_radius = float(a[1])
		pm.height = float(a[2])
		pm.radial_segments = 6
		pk.mesh = pm
		pk.material_override = stone_mat
		pk.position = a[0] as Vector3
		add_child(pk)

	# Miniature Blackthorne Citadel & Crimson/Brass Army Pawns on the table
	_add_decor_box(Vector3(-0.18, 1.24, tz + 0.05), Vector3(0.28, 0.18, 0.22), brass_mat)
	for pawn_pos: Vector3 in [Vector3(-1.15, 1.20, tz + 0.35), Vector3(0.75, 1.20, tz + 0.22), Vector3(0.22, 1.20, tz + 0.48)]:
		var pw := MeshInstance3D.new()
		var pwm := CylinderMesh.new()
		pwm.top_radius = 0.035
		pwm.bottom_radius = 0.055
		pwm.height = 0.14
		pw.mesh = pwm
		pw.material_override = crimson_mat
		pw.position = pawn_pos
		add_child(pw)

	# Rolled Parchment Scroll + Brass Candlesticks with live candle flames
	var scroll := MeshInstance3D.new()
	var scm := CylinderMesh.new()
	scm.top_radius = 0.055
	scm.bottom_radius = 0.055
	scm.height = 0.95
	scroll.mesh = scm
	scroll.material_override = vmat
	scroll.rotation_degrees = Vector3(90.0, 18.0, 0.0)
	scroll.position = Vector3(1.85, 1.18, tz + 0.25)
	add_child(scroll)

	# Genuine CC0 Poly Haven Brass Candleholders grounded flush on War Table top (y=1.12)
	for cpos: Vector3 in [Vector3(-2.08, 1.12, tz + 1.02), Vector3(2.02, 1.12, tz - 0.98), Vector3(-2.02, 1.12, tz - 0.98)]:
		var candle_prop: Node3D = _load_glb_grounded("res://assets/models/props/prop_candle/prop_candle.gltf", 1.12, 0.004)
		if candle_prop != null:
			candle_prop.position = cpos
			add_child(candle_prop)
		add_child(_make_flame_orb(cpos + Vector3(0.0, 0.36, 0.0), 0.028))
		var cl := OmniLight3D.new()
		cl.light_color = Color(1.0, 0.72, 0.36)
		cl.light_energy = 0.72
		cl.omni_range = 4.2
		cl.position = cpos + Vector3(0.0, 0.45, 0.0)
		add_child(cl)
		_candle_lights.append(cl)

	# Interactive War-Table Trigger (Return to 3D Continent Atlas)
	var wt_interact := _make_interact_prop("WarTableInteract", Vector3(0.0, 1.1, tz), Vector3(5.0, 1.8, 3.2), "Survey Seven Empires 3D Atlas", func(_p: Node) -> void: Events.keep_mode_requested.emit(false))
	add_child(wt_interact)

func _build_roaring_hearth(stone_mat: Material, pillar_mat: Material, brass_mat: Material, crimson_mat: Material, oak_mat: Material) -> void:
	# Carved Stone Hearth Archway + Tapered Chimney Hood + Hearth Apron + Stacked Burning Oak Logs
	_add_decor_box(Vector3(0.0, 0.08, -13.9), Vector3(6.8, 0.16, 2.2), pillar_mat)
	# Left & Right Stone Jambs
	_add_static_box("HearthJambL", Vector3(-2.35, 1.8, -14.5), Vector3(1.2, 3.6, 1.5), pillar_mat)
	_add_static_box("HearthJambR", Vector3(2.35, 1.8, -14.5), Vector3(1.2, 3.6, 1.5), pillar_mat)
	# Heavy Carved Stone Lintel + Mantle Shelf + Tapered Chimney Breast
	_add_static_box("HearthLintel", Vector3(0.0, 3.55, -14.4), Vector3(6.2, 0.65, 1.75), pillar_mat)
	_add_decor_box(Vector3(0.0, 3.92, -14.32), Vector3(6.5, 0.16, 1.95), stone_mat)
	_add_static_box("ChimneyBreast", Vector3(0.0, 7.2, -14.7), Vector3(4.6, 6.6, 1.3), stone_mat)

	# Heraldic Shield Plaque over the Fireplace Mantle + flanking crimson wall banners
	_add_decor_box(Vector3(0.0, 5.2, -14.0), Vector3(1.15, 1.35, 0.12), brass_mat)
	_add_decor_box(Vector3(0.0, 5.2, -13.94), Vector3(0.95, 1.15, 0.10), crimson_mat)
	for bx: float in [-4.5, 4.5]:
		_add_decor_box(Vector3(bx, 5.4, -14.92), Vector3(1.2, 3.4, 0.06), crimson_mat)
		_add_decor_box(Vector3(bx, 7.12, -14.90), Vector3(1.36, 0.10, 0.10), brass_mat)

	# Dark charred fireback recess + stacked firewood logs + glowing ember bed
	var char_mat := StandardMaterial3D.new()
	char_mat.albedo_color = Color(0.06, 0.045, 0.04)
	char_mat.roughness = 0.96
	_add_decor_box(Vector3(0.0, 1.65, -15.02), Vector3(3.6, 3.2, 0.15), char_mat)

	for log_spec: Array in [
		[Vector3(-0.6, 0.34, -14.45), Vector3(0.0, 14.0, 84.0)],
		[Vector3(0.55, 0.34, -14.42), Vector3(0.0, -18.0, 86.0)],
		[Vector3(0.0, 0.56, -14.48), Vector3(10.0, 6.0, 90.0)]
	]:
		var lg := MeshInstance3D.new()
		var lgm := CylinderMesh.new()
		lgm.top_radius = 0.14
		lgm.bottom_radius = 0.16
		lgm.height = 1.65
		lg.mesh = lgm
		lg.material_override = oak_mat
		lg.position = log_spec[0] as Vector3
		lg.rotation_degrees = log_spec[1] as Vector3
		add_child(lg)

	# Glowing red-amber coal bed beneath logs (grounded ember glow without clipped white bloom)
	var coal_mat := StandardMaterial3D.new()
	coal_mat.albedo_color = Color(0.88, 0.28, 0.05)
	coal_mat.emission_enabled = true
	coal_mat.emission = Color(1.0, 0.34, 0.06) * 2.1
	_add_decor_box(Vector3(0.0, 0.20, -14.42), Vector3(2.8, 0.14, 0.72), coal_mat)

	# Crisp layered hearth flames & rising embers visible warmly above the oak logs
	for hx: float in [-0.78, 0.0, 0.78]:
		add_child(_make_crisp_flame_assembly(Vector3(hx, 0.62, -14.38), 1.65 if is_zero_approx(hx) else 1.30, 24, true))

	_hearth_light = OmniLight3D.new()
	_hearth_light.light_color = Color(1.0, 0.54, 0.20)
	_hearth_light.light_energy = 4.2
	_hearth_light.omni_range = 24.0
	_hearth_light.shadow_enabled = true
	_hearth_light.position = Vector3(0.0, 2.0, -13.1)
	add_child(_hearth_light)

func _build_armory_rack(oak_mat: Material, brass_mat: Material, dark_iron_mat: Material) -> void:
	_add_static_box("ArmoryRackBase", Vector3(6.2, 0.14, 0.0), Vector3(0.75, 0.28, 3.0), oak_mat)
	_add_contact_shadow(Vector3(6.2, 0.008, 0.0), Vector2(1.25, 3.45), 0.52)
	for rz: float in [-1.3, 1.3]:
		_add_decor_box(Vector3(6.2, 1.05, rz), Vector3(0.24, 1.85, 0.20), oak_mat)
	_add_decor_box(Vector3(6.2, 1.75, 0.0), Vector3(0.32, 0.14, 2.9), brass_mat)
	_add_decor_box(Vector3(6.2, 0.95, 0.0), Vector3(0.28, 0.10, 2.8), dark_iron_mat)

	# Mount actual 3D Blackthorne weapons visibly on the Armory Rack!
	var rack_weapons: Array = [
		["res://assets/models/weapons/wpn_garamov_longsword.glb", Vector3(6.1, 1.05, -0.72), Vector3(0.0, 90.0, 12.0)],
		["res://assets/models/weapons/wpn_black_banner_halberd.glb", Vector3(6.1, 0.95, 0.0), Vector3(0.0, 90.0, 8.0)],
		["res://assets/models/weapons/wpn_kite_shield.glb", Vector3(6.02, 1.15, 0.78), Vector3(0.0, -90.0, 0.0)]
	]
	for rw: Variant in rack_weapons:
		var a: Array = rw as Array
		var w_inst: Node3D = WeaponSocketRig.load_glb_instance(str(a[0]))
		if w_inst != null:
			w_inst.position = a[1] as Vector3
			w_inst.rotation_degrees = a[2] as Vector3
			add_child(w_inst)

	var armory_interact := _make_interact_prop("ArmoryInteract", Vector3(6.0, 1.0, 0.0), Vector3(1.8, 2.2, 3.2), "Swap Weapon at Blackthorne Armory", func(p: Node) -> void:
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
		eq.size = Vector2(0.022, 0.032)
		var eqmat := StandardMaterial3D.new()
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
	return mi

func _add_decor_box(pos: Vector3, sz: Vector3, mat: Material) -> void:
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = sz
	mi.mesh = bm
	mi.material_override = mat
	mi.position = pos
	add_child(mi)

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
	body.add_child(mi)
	add_child(body)

func _make_interact_prop(n: String, pos: Vector3, sz: Vector3, label_text: String, cb: Callable) -> StaticBody3D:
	var body := StaticBody3D.new()
	body.name = n
	body.collision_layer = (1 << 5) # Layer 6: Interact
	body.collision_mask = 0
	body.position = pos
	var col := CollisionShape3D.new()
	var b := BoxShape3D.new()
	b.size = sz
	col.shape = b
	body.add_child(col)
	var script := GDScript.new()
	script.source_code = "extends StaticBody3D\nvar _lbl: String = ''\nvar _cb: Callable\nfunc get_interact_label() -> String:\n\treturn _lbl\nfunc on_interact(p: Node) -> void:\n\tif _cb.is_valid():\n\t\t_cb.call(p)\n"
	script.reload()
	body.set_script(script)
	body.set("_lbl", label_text)
	body.set("_cb", cb)
	return body

func _build_archive_lectern(oak_mat: Material, brass_mat: Material) -> void:
	var lp := Vector3(-6.0, 0.0, 0.2)
	_add_static_box("ArchiveLectern", lp + Vector3(0.0, 0.62, 0.0), Vector3(0.85, 1.24, 0.72), oak_mat)
	_add_contact_shadow(lp, Vector2(1.30, 1.18), 0.52)
	var desk := MeshInstance3D.new()
	var dm := BoxMesh.new()
	dm.size = Vector3(0.92, 0.10, 0.76)
	desk.mesh = dm
	desk.material_override = oak_mat
	desk.position = lp + Vector3(0.0, 1.28, 0.0)
	desk.rotation_degrees = Vector3(0.0, 0.0, -24.0)
	add_child(desk)
	var book := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(0.56, 0.06, 0.64)
	book.mesh = bm
	var vmat := StandardMaterial3D.new()
	vmat.albedo_color = Color(0.88, 0.82, 0.68)
	book.material_override = vmat
	book.position = lp + Vector3(0.04, 1.35, 0.0)
	book.rotation_degrees = Vector3(0.0, 0.0, -24.0)
	add_child(book)
	_add_decor_box(lp + Vector3(0.0, 1.22, 0.0), Vector3(0.95, 0.04, 0.80), brass_mat)

	var lect_interact := _make_interact_prop("ArchiveLecternInteract", lp + Vector3(0.0, 1.0, 0.0), Vector3(1.8, 2.0, 1.8), "Consult Great Survey Archive (1,025 Cards)", func(_p: Node) -> void:
		Events.keep_mode_requested.emit(false)
		CampaignState.add_chronicle("Eldar consulted the Great Survey Archive lectern inside Blackthorne Keep.")
	)
	add_child(lect_interact)

func _build_vargan_companion() -> void:
	# Sculpted grounded black highland wolf seated alertly beside the hearth firelight
	var root := Node3D.new()
	root.name = "VarganWolf3D"
	root.position = Vector3(-2.6, 0.0, -10.8)
	root.rotation_degrees.y = 26.0
	add_child(root)
	_vargan_node = root
	_add_contact_shadow(root.position, Vector2(1.15, 1.25), 0.54)

	var fur_mat := StandardMaterial3D.new()
	fur_mat.albedo_texture = Vault.load_art_texture("assets/textures/micro/forest-floor.webp")
	fur_mat.albedo_color = Color(0.11, 0.11, 0.13)
	fur_mat.roughness = 0.94
	var eye_mat := StandardMaterial3D.new()
	eye_mat.albedo_color = Color(0.92, 0.68, 0.22)
	eye_mat.emission_enabled = true
	eye_mat.emission = Color(0.85, 0.58, 0.14) * 1.4

	# Seated wolf torso, chest ruff, haunches, forelegs, head, pointed ears & bushy tail
	var body := MeshInstance3D.new()
	var bm := CapsuleMesh.new()
	bm.radius = 0.24
	bm.height = 0.82
	body.mesh = bm
	body.material_override = fur_mat
	body.position = Vector3(0.0, 0.44, -0.05)
	body.rotation_degrees = Vector3(38.0, 0.0, 0.0)
	root.add_child(body)

	var head := MeshInstance3D.new()
	var hm := SphereMesh.new()
	hm.radius = 0.17
	head.mesh = hm
	head.material_override = fur_mat
	head.position = Vector3(0.0, 0.88, 0.22)
	head.scale = Vector3(0.92, 0.88, 1.15)
	root.add_child(head)

	var snout := MeshInstance3D.new()
	var sm := BoxMesh.new()
	sm.size = Vector3(0.12, 0.10, 0.20)
	snout.mesh = sm
	snout.material_override = fur_mat
	snout.position = Vector3(0.0, 0.84, 0.38)
	root.add_child(snout)

	for sx: float in [-0.08, 0.08]:
		var ear := MeshInstance3D.new()
		var em := CylinderMesh.new()
		em.top_radius = 0.008
		em.bottom_radius = 0.045
		em.height = 0.14
		ear.mesh = em
		ear.material_override = fur_mat
		ear.position = Vector3(sx, 1.03, 0.20)
		ear.rotation_degrees = Vector3(0.0, 0.0, -14.0 if sx > 0.0 else 14.0)
		root.add_child(ear)

		var eye := MeshInstance3D.new()
		var eym := SphereMesh.new()
		eym.radius = 0.022
		eye.mesh = eym
		eye.material_override = eye_mat
		eye.position = Vector3(sx * 0.72, 0.90, 0.35)
		root.add_child(eye)

		var leg := MeshInstance3D.new()
		var lm := CylinderMesh.new()
		lm.top_radius = 0.055
		lm.bottom_radius = 0.045
		lm.height = 0.56
		leg.mesh = lm
		leg.material_override = fur_mat
		leg.position = Vector3(sx * 1.45, 0.28, 0.22)
		root.add_child(leg)

	var tail := MeshInstance3D.new()
	var tm := CapsuleMesh.new()
	tm.radius = 0.065
	tm.height = 0.52
	tail.mesh = tm
	tail.material_override = fur_mat
	tail.position = Vector3(0.0, 0.16, -0.44)
	tail.rotation_degrees = Vector3(72.0, 0.0, 0.0)
	root.add_child(tail)

	# Removed overlapping Vargan Label3D — projected cleanly via KeepHUD 2D nameplate overlay!

	var v_interact := _make_interact_prop("VarganInteract", root.position + Vector3(0.0, 0.55, 0.0), Vector3(1.4, 1.2, 1.4), "Greet Vargan (Highland Hound-Wolf)", func(_p: Node) -> void:
		CampaignState.add_chronicle("Vargan leans his scarred shoulder quietly against Eldar Garamov's gauntlet beside the hearth.")
		AudioManager.play_sfx("parchment-unfold")
	)
	add_child(v_interact)

func get_projected_nameplates() -> Array[Dictionary]:
	## Returns world-space anchors for clean 2D screen-projected badges (zero torch-flame collision!).
	var out: Array[Dictionary] = []
	for npc: CourtNPC in _court_npcs:
		if is_instance_valid(npc):
			out.append({
				"id": npc.character_id,
				"name": npc.display_name,
				"title": npc.role_title,
				"pos": npc.global_position + Vector3(0.0, 2.28, 0.0)
			})
	if _vargan_node != null and is_instance_valid(_vargan_node):
		out.append({
			"id": "vargan",
			"name": "Vargan",
			"title": "Highland Hound-Wolf",
			"pos": _vargan_node.global_position + Vector3(0.0, 1.32, 0.0)
		})
	return out

func _build_hall_dust_motes() -> void:
	var gp := GPUParticles3D.new()
	gp.name = "HallDustMotes3D"
	gp.position = Vector3(0.0, 4.2, -1.0)
	gp.amount = 140
	gp.lifetime = 8.5
	var pmat := ParticleProcessMaterial.new()
	pmat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	pmat.emission_box_extents = Vector3(8.5, 3.6, 11.5)
	pmat.direction = Vector3(0.2, 0.15, 0.1)
	pmat.spread = 180.0
	pmat.initial_velocity_min = 0.06
	pmat.initial_velocity_max = 0.18
	pmat.gravity = Vector3(0.0, -0.02, 0.0)
	pmat.scale_min = 0.018
	pmat.scale_max = 0.042
	gp.process_material = pmat
	var q := QuadMesh.new()
	q.size = Vector2(0.06, 0.06)
	var fgrad := Gradient.new()
	fgrad.offsets = PackedFloat32Array([0.0, 0.5, 1.0])
	fgrad.colors = PackedColorArray([Color(1.0, 0.90, 0.70, 0.55), Color(0.95, 0.85, 0.65, 0.22), Color(1, 1, 1, 0.0)])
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
	qmat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	qmat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	qmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	q.material = qmat
	gp.draw_pass_1 = q
	add_child(gp)

func _spawn_eldar_and_court() -> void:
	eldar = EldarController.new()
	eldar.name = "EldarGaramov3D"
	eldar.position = Vector3(0.0, 0.028, 4.4)
	add_child(eldar)

	# Councilors gathered naturally around the Carved Oak War Table wearing AAA regalia & facing Eldar!
	var npcs: Array = [
		["aliya_jamiyeva", "Aliya Jamiyeva", "Sovereign Consort", Vector3(-3.0, 0.0, -3.5), 24.0, "res://assets/models/characters/char_black_banner_infantry.glb", "", &"councilor_formal", Color(0.32, 0.14, 0.19), &"aliya"],
		["cedric_ravenshield", "Cedric Ravenshield", "Black Banner Marshal", Vector3(3.0, 0.0, -3.5), -24.0, "res://assets/models/characters/char_black_banner_infantry.glb", "wpn_black_banner_halberd", &"halberd_guard", Color(0.20, 0.22, 0.26), &"cedric"],
		["korvin_varga", "Korvin Varga", "Deep Reach Master Engineer", Vector3(-3.5, 0.0, -0.4), 48.0, "res://assets/models/characters/char_blackthorne_crossbow.glb", "", &"councilor_formal", Color(0.30, 0.26, 0.21), &"korvin"],
		["alistair_penrose", "Lord Alistair Penrose", "House Chancellor", Vector3(3.5, 0.0, -0.2), -48.0, "res://assets/models/characters/char_blackthorne_crossbow.glb", "", &"councilor_formal", Color(0.26, 0.20, 0.15), &"alistair"]
	]
	_npc_head_bones.clear()
	_npc_head_rests.clear()
	for spec: Variant in npcs:
		var arr: Array = spec as Array
		var npc := CourtNPC.new()
		npc.name = "NPC_" + str(arr[0])
		npc.position = arr[3] as Vector3
		npc.rotation_degrees.y = float(arr[4])
		add_child(npc)
		npc.setup_npc(str(arr[0]), str(arr[1]), str(arr[2]), str(arr[5]), str(arr[6]), arr[7] as StringName, arr[8] as Color, arr[9] as StringName)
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
	eldar.position = Vector3(0.0, 0.028, 4.4)
	eldar.active_control = true
	eldar.camera.make_current()
	AudioManager.play_mood("court")

func exit_keep() -> void:
	active = false
	visible = false
	eldar.active_control = false
	Events.interact_prompt_changed.emit("", false)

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
		_vargan_node.scale.y = 1.0 + sin(t * 1.8) * 0.018
	# Subtle asynchronous breathing & head-look idle motion on Court Councilors (never perturbs weapon sockets)
	for k: int in range(_court_npcs.size()):
		var npc: CourtNPC = _court_npcs[k]
		if not is_instance_valid(npc) or npc.rig == null or npc.rig.skeleton == null:
			continue
		var phase: float = float(k) * 1.65
		npc.rig.scale.y = 1.0 + sin(t * 1.55 + phase) * 0.008
		if k < _npc_head_bones.size() and _npc_head_bones[k] >= 0:
			var look_yaw: float = sin(t * 0.42 + phase) * 0.095
			var breath_pitch: float = sin(t * 1.55 + phase + 0.5) * 0.032
			var q_off: Quaternion = Quaternion.from_euler(Vector3(breath_pitch, look_yaw, 0.0))
			npc.rig.skeleton.set_bone_pose_rotation(_npc_head_bones[k], _npc_head_rests[k] * q_off)
