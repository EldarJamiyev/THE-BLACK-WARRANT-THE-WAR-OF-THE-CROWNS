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

func _ready() -> void:
	visible = false
	_build_great_hall()
	_spawn_eldar_and_court()

func _build_great_hall() -> void:
	var stone_mat := StandardMaterial3D.new()
	stone_mat.albedo_texture = Vault.load_art_texture("assets/textures/micro/alpine-rock.webp")
	stone_mat.albedo_color = Color(0.38, 0.39, 0.42)
	stone_mat.uv1_triplanar = true
	stone_mat.uv1_scale = Vector3(0.32, 0.32, 0.32)
	stone_mat.roughness = 0.88

	var pillar_mat := StandardMaterial3D.new()
	pillar_mat.albedo_texture = Vault.load_art_texture("assets/textures/micro/alpine-rock.webp")
	pillar_mat.albedo_color = Color(0.42, 0.43, 0.46)
	pillar_mat.uv1_triplanar = true
	pillar_mat.uv1_scale = Vector3(0.42, 0.42, 0.42)
	pillar_mat.roughness = 0.82

	var floor_mat := StandardMaterial3D.new()
	floor_mat.albedo_texture = Vault.load_art_texture("assets/textures/micro/alpine-rock.webp")
	floor_mat.albedo_color = Color(0.28, 0.30, 0.33)
	floor_mat.uv1_triplanar = true
	floor_mat.uv1_scale = Vector3(0.45, 0.45, 0.45)
	floor_mat.roughness = 0.68

	var oak_mat := StandardMaterial3D.new()
	oak_mat.albedo_color = Color(0.23, 0.145, 0.085)
	oak_mat.roughness = 0.66

	var dark_iron_mat := StandardMaterial3D.new()
	dark_iron_mat.albedo_color = Color(0.11, 0.115, 0.125)
	dark_iron_mat.metallic = 0.86
	dark_iron_mat.roughness = 0.36

	var brass_mat := StandardMaterial3D.new()
	brass_mat.albedo_color = Color(0.78, 0.61, 0.28)
	brass_mat.metallic = 0.88
	brass_mat.roughness = 0.28

	var crimson_mat := StandardMaterial3D.new()
	crimson_mat.albedo_color = Color(0.44, 0.11, 0.12)
	crimson_mat.roughness = 0.86

	# Solid slate flagstone floor + outer Gothic basalt walls + high vaulted stone ceiling
	_add_static_box("HallFloor", Vector3(0.0, -0.25, 0.0), Vector3(24.0, 0.5, 32.0), floor_mat)
	_add_static_box("NorthWall", Vector3(0.0, 5.5, -15.5), Vector3(24.0, 11.0, 1.0), stone_mat)
	_add_static_box("SouthWall", Vector3(0.0, 5.5, 15.5), Vector3(24.0, 11.0, 1.0), stone_mat)
	_add_static_box("WestWall", Vector3(-11.5, 5.5, 0.0), Vector3(1.0, 11.0, 32.0), stone_mat)
	_add_static_box("EastWall", Vector3(11.5, 5.5, 0.0), Vector3(1.0, 11.0, 32.0), stone_mat)
	_add_static_box("VaultCeiling", Vector3(0.0, 10.8, 0.0), Vector3(25.0, 0.6, 33.0), stone_mat)

	# Royal Woven Crimson-and-Gold Carpet Runner down the nave (matching great-hall-interior-aaa-v2.jpg)
	_add_decor_box(Vector3(0.0, 0.015, -1.5), Vector3(5.6, 0.02, 23.0), brass_mat)
	_add_decor_box(Vector3(0.0, 0.022, -1.5), Vector3(5.2, 0.02, 22.6), crimson_mat)
	# Inner gold weave border
	for cx: float in [-2.35, 2.35]:
		_add_decor_box(Vector3(cx, 0.028, -1.5), Vector3(0.10, 0.015, 22.0), brass_mat)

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

			# Wall-mounted Iron Torch Sconce with live glowing flame
			var torch_x: float = x_p + side_in * 1.1
			_add_decor_box(Vector3(torch_x, 3.1, z_p + 0.55), Vector3(0.14, 0.58, 0.14), dark_iron_mat)
			var fl := _make_flame_orb(Vector3(torch_x, 3.55, z_p + 0.55), 0.14)
			add_child(fl)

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

	# Roaring Sculpted Stone Hearth Fireplace at North End with Logs & GPUParticles3D Flames
	_build_roaring_hearth(stone_mat, pillar_mat, brass_mat, crimson_mat, oak_mat)

	# Real 8K Watch Braziers with flickering firelights flanking the nave
	for sp: Vector3 in [Vector3(-5.8, 0.0, -7.2), Vector3(5.8, 0.0, -7.2), Vector3(-5.8, 0.0, 5.2), Vector3(5.8, 0.0, 5.2)]:
		var brazier: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/watch-brazier-heather.glb")
		if brazier != null:
			brazier.position = sp
			brazier.scale = Vector3.ONE * 0.52
			add_child(brazier)
		add_child(_make_fire_particles(sp + Vector3(0.0, 1.35, 0.0), 0.28, 36))
		var l := OmniLight3D.new()
		l.light_color = Color(1.0, 0.66, 0.30)
		l.light_energy = 2.6
		l.omni_range = 14.0
		l.position = sp + Vector3(0.0, 2.2, 0.0)
		add_child(l)
		_sconce_lights.append(l)

	# Interactive Blackthorne Armory Weapon Rack with real mounted 3D weapons!
	_build_armory_rack(oak_mat, brass_mat, dark_iron_mat)

	# Cool Nordic Dawn Ambient Fill + Warm Royal Overhead Key Light (cinematic blue/gold contrast!)
	var dawn_fill := DirectionalLight3D.new()
	dawn_fill.light_color = Color(0.68, 0.78, 0.94)
	dawn_fill.light_energy = 0.42
	dawn_fill.rotation_degrees = Vector3(-32.0, -68.0, 0.0)
	add_child(dawn_fill)

	var table_fill := OmniLight3D.new()
	table_fill.light_color = Color(1.0, 0.85, 0.66)
	table_fill.light_energy = 3.2
	table_fill.omni_range = 16.0
	table_fill.position = Vector3(0.0, 4.8, 1.8)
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
	glass_mat.albedo_color = Color(0.68, 0.80, 0.95)
	glass_mat.emission_enabled = true
	glass_mat.emission = Color(0.58, 0.74, 0.96) * 1.85
	glass_mat.roughness = 0.20

	for wz: float in [-6.8, 0.0, 6.8]:
		# Glowing leaded lancet glass pane recessed in West wall
		_add_decor_box(Vector3(-10.92, 5.0, wz), Vector3(0.12, 5.2, 2.0), glass_mat)
		# Gothic stone mullions & tracery bars
		_add_decor_box(Vector3(-10.82, 5.0, wz), Vector3(0.14, 5.3, 0.14), frame_mat)
		_add_decor_box(Vector3(-10.82, 5.4, wz), Vector3(0.14, 0.14, 2.1), frame_mat)
		_add_decor_box(Vector3(-10.82, 3.4, wz), Vector3(0.14, 0.14, 2.1), frame_mat)
		_add_decor_box(Vector3(-10.82, 2.35, wz), Vector3(0.32, 0.28, 2.4), frame_mat)

		# Cool Nordic blue-silver dawn spotlight casting natural daylight pools across the flagstones
		var spot := SpotLight3D.new()
		spot.light_color = Color(0.70, 0.84, 1.0)
		spot.light_energy = 5.4
		spot.spot_range = 20.0
		spot.spot_angle = 38.0
		spot.spot_attenuation = 0.75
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
		_add_decor_box(Vector3(lx, 0.12, tz), Vector3(0.68, 0.22, 2.35), oak_mat)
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

	for cpos: Vector3 in [Vector3(-2.05, 1.28, tz + 0.95), Vector3(1.98, 1.28, tz - 0.92), Vector3(-1.95, 1.28, tz - 0.92)]:
		var stick := MeshInstance3D.new()
		var stm := CylinderMesh.new()
		stm.top_radius = 0.04
		stm.bottom_radius = 0.09
		stm.height = 0.32
		stick.mesh = stm
		stick.material_override = brass_mat
		stick.position = cpos
		add_child(stick)
		add_child(_make_flame_orb(cpos + Vector3(0.0, 0.24, 0.0), 0.055))
		var cl := OmniLight3D.new()
		cl.light_color = Color(1.0, 0.74, 0.38)
		cl.light_energy = 1.1
		cl.omni_range = 4.5
		cl.position = cpos + Vector3(0.0, 0.36, 0.0)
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

	# Glowing red-amber coal bed beneath logs
	var coal_mat := StandardMaterial3D.new()
	coal_mat.albedo_color = Color(0.95, 0.32, 0.06)
	coal_mat.emission_enabled = true
	coal_mat.emission = Color(1.0, 0.38, 0.07) * 3.8
	_add_decor_box(Vector3(0.0, 0.22, -14.45), Vector3(2.8, 0.16, 0.72), coal_mat)

	# Roaring GPUParticles3D Flames & Rising Glowing Sparks inside the Hearth!
	add_child(_make_fire_particles(Vector3(0.0, 0.55, -14.42), 0.95, 110))

	_hearth_light = OmniLight3D.new()
	_hearth_light.light_color = Color(1.0, 0.58, 0.22)
	_hearth_light.light_energy = 6.8
	_hearth_light.omni_range = 28.0
	_hearth_light.shadow_enabled = true
	_hearth_light.position = Vector3(0.0, 2.0, -13.2)
	add_child(_hearth_light)

func _build_armory_rack(oak_mat: Material, brass_mat: Material, dark_iron_mat: Material) -> void:
	_add_static_box("ArmoryRackBase", Vector3(6.2, 0.14, 0.0), Vector3(0.75, 0.28, 3.0), oak_mat)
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

func _make_flame_orb(pos: Vector3, rad: float) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = rad
	sm.height = rad * 2.4
	mi.mesh = sm
	var fm := StandardMaterial3D.new()
	fm.albedo_color = Color(1.0, 0.78, 0.34)
	fm.emission_enabled = true
	fm.emission = Color(1.0, 0.56, 0.14) * 4.5
	mi.material_override = fm
	mi.position = pos
	return mi

func _make_fire_particles(pos: Vector3, spread_x: float, count: int) -> GPUParticles3D:
	var gp := GPUParticles3D.new()
	gp.position = pos
	gp.amount = count
	gp.lifetime = 1.15
	var pmat := ParticleProcessMaterial.new()
	pmat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	pmat.emission_box_extents = Vector3(spread_x, 0.12, 0.22)
	pmat.direction = Vector3(0.0, 1.0, 0.0)
	pmat.spread = 16.0
	pmat.initial_velocity_min = 0.85
	pmat.initial_velocity_max = 1.85
	pmat.gravity = Vector3(0.0, 0.65, 0.0)
	pmat.scale_min = 0.12
	pmat.scale_max = 0.34
	var cgrad := Gradient.new()
	cgrad.offsets = PackedFloat32Array([0.0, 0.42, 0.80, 1.0])
	cgrad.colors = PackedColorArray([
		Color(1.0, 0.92, 0.55, 0.92),
		Color(1.0, 0.48, 0.10, 0.85),
		Color(0.75, 0.18, 0.04, 0.45),
		Color(0.15, 0.08, 0.06, 0.0)
	])
	var cramp := GradientTexture1D.new()
	cramp.gradient = cgrad
	pmat.color_ramp = cramp
	gp.process_material = pmat

	var quad := QuadMesh.new()
	quad.size = Vector2(0.42, 0.55)
	var fgrad := Gradient.new()
	fgrad.offsets = PackedFloat32Array([0.0, 0.5, 1.0])
	fgrad.colors = PackedColorArray([Color(1, 1, 1, 1.0), Color(1, 0.85, 0.5, 0.55), Color(1, 0.4, 0.1, 0.0)])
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
	qmat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	qmat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	qmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	quad.material = qmat
	gp.draw_pass_1 = quad
	return gp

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

func _spawn_eldar_and_court() -> void:
	eldar = EldarController.new()
	eldar.name = "EldarGaramov3D"
	eldar.position = Vector3(0.0, 0.05, 4.4)
	add_child(eldar)

	# Councilors gathered naturally around the Carved Oak War Table (matching great-hall-interior-aaa-v2.jpg!)
	var npcs: Array = [
		["aliya_jamiyeva", "Aliya Jamiyeva", "Sovereign Consort", Vector3(-3.0, 0.0, -3.5), 34.0, "res://assets/models/characters/char_black_banner_infantry.glb", "", &"councilor_formal", Color(0.28, 0.14, 0.18)],
		["cedric_ravenshield", "Cedric Ravenshield", "Black Banner Marshal", Vector3(3.0, 0.0, -3.5), -34.0, "res://assets/models/characters/char_black_banner_infantry.glb", "wpn_black_banner_halberd", &"halberd_guard", Color(0.20, 0.22, 0.26)],
		["korvin_varga", "Korvin Varga", "Deep Reach Master Engineer", Vector3(-3.5, 0.0, -0.4), 78.0, "res://assets/models/characters/char_blackthorne_crossbow.glb", "", &"councilor_formal", Color(0.30, 0.26, 0.21)],
		["alistair_penrose", "Lord Alistair Penrose", "House Chancellor", Vector3(3.5, 0.0, -0.2), -78.0, "res://assets/models/characters/char_blackthorne_crossbow.glb", "", &"councilor_formal", Color(0.26, 0.21, 0.16)]
	]
	for spec: Variant in npcs:
		var arr: Array = spec as Array
		var npc := CourtNPC.new()
		npc.name = "NPC_" + str(arr[0])
		npc.position = arr[3] as Vector3
		npc.rotation_degrees.y = float(arr[4])
		add_child(npc)
		npc.setup_npc(str(arr[0]), str(arr[1]), str(arr[2]), str(arr[5]), str(arr[6]), arr[7] as StringName, arr[8] as Color)
		_court_npcs.append(npc)

func enter_keep() -> void:
	active = true
	visible = true
	eldar.position = Vector3(0.0, 0.05, 4.4)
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
		_hearth_light.light_energy = 6.5 + sin(t * 7.2) * 0.65 + sin(t * 13.4) * 0.28
	for i: int in range(_sconce_lights.size()):
		_sconce_lights[i].light_energy = 2.6 + sin(t * 5.6 + float(i) * 1.4) * 0.28
	for j: int in range(_candle_lights.size()):
		_candle_lights[j].light_energy = 1.05 + sin(t * 8.4 + float(j) * 2.1) * 0.16
