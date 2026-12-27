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

			# Wall-mounted Iron Torch Sconce flush on pillar shaft with crisp tapered flame (zero blown-out spheres)
			var bracket_x: float = x_p + side_in * 0.86
			var torch_x: float = x_p + side_in * 1.04
			_add_decor_box(Vector3(bracket_x, 3.05, z_p + 0.55), Vector3(0.30, 0.08, 0.08), dark_iron_mat)
			_add_decor_box(Vector3(torch_x, 3.16, z_p + 0.55), Vector3(0.11, 0.54, 0.11), dark_iron_mat)
			_add_decor_box(Vector3(torch_x, 3.44, z_p + 0.55), Vector3(0.18, 0.07, 0.18), dark_iron_mat)
			add_child(_make_crisp_flame_assembly(Vector3(torch_x, 3.50, z_p + 0.55), 0.56, 12, false))

		# Gothic Pointed Vault Arch spanning East-West between paired pillars (batched into 1 draw call via _add_decor_box_xform!)
		for arch_seg: int in range(7):
			var frac: float = float(arch_seg) / 6.0
			var ax: float = lerpf(-7.2, 7.2, frac)
			var arch_h: float = 8.4 + sin(frac * PI) * 2.1
			var tilt: float = cos(frac * PI) * 0.42
			_add_decor_box_xform(Transform3D(Basis(Vector3.FORWARD, -tilt), Vector3(ax, arch_h, z_p)), Vector3(2.6, 0.58, 0.68), pillar_mat)

	# Real Blender-sculpted Gothic Great Hall furniture, hearth crest & Modular Gothic stonework arches (Zero BoxMesh furniture!)
	var hall_kit: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep_gothic_hall_kit.glb")
	if hall_kit != null:
		hall_kit.name = "GothicGreatHallKit3D"
		_set_shadows_recursive(hall_kit, false)
		add_child(hall_kit)

	# Tall Gothic Lancet Windows on West Wall casting cool Nordic blue-silver dawn shafts!
	_build_gothic_dawn_windows(pillar_mat)

	# Two Suspended Wrought-Iron Wheel Chandeliers overhead
	for cz: float in [-6.8, 1.8]:
		_build_iron_chandelier(Vector3(0.0, 7.4, cz), dark_iron_mat, brass_mat)

	# Centerpiece Carved Oak War Table with 3D Miniature Garamov Topographic Relief & Candlesticks
	_build_sculpted_war_table(oak_mat, brass_mat, crimson_mat, stone_mat)

	# Sovereign High-Backed Carved Oak & Brass Chair at the head of the War Table + solid Layer-1 collider (blocks walking & climbing!)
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
			_set_shadows_recursive(brazier, false)
			add_child(brazier)
		_add_contact_shadow(sp, Vector2(1.25, 1.25), 0.55)
		add_child(_make_crisp_flame_assembly(sp + Vector3(0.0, 1.12, 0.0), 0.72, 16, false))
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

	# Cool Nordic Dawn Ambient Fill + Restrained Warm Overhead Key (single orthogonal shadow split = <260 draw calls!)
	var dawn_fill := DirectionalLight3D.new()
	dawn_fill.light_color = Color(0.62, 0.76, 0.95)
	dawn_fill.light_energy = 0.34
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

	var table_fill := OmniLight3D.new()
	table_fill.light_color = Color(1.0, 0.82, 0.60)
	table_fill.light_energy = 1.35
	table_fill.omni_range = 14.0
	table_fill.position = Vector3(0.0, 4.6, 1.5)
	add_child(table_fill)

	# Box-Projected ReflectionProbe for realistic dark steel & hammered brass sheen (Rule #182)
	var probe := ReflectionProbe.new()
	probe.update_mode = ReflectionProbe.UPDATE_ONCE
	probe.box_projection = true
	probe.size = Vector3(24.0, 11.0, 32.0)
	probe.position = Vector3(0.0, 5.2, 0.0)
	probe.intensity = 0.82
	add_child(probe)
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

	# 8 candles around the wheel (batched into 2 meshes per chandelier instead of 16!)
	var cup_st := SurfaceTool.new()
	cup_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var orb_st := SurfaceTool.new()
	orb_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var cupm := CylinderMesh.new()
	cupm.top_radius = 0.07
	cupm.bottom_radius = 0.05
	cupm.height = 0.24
	var orbm := SphereMesh.new()
	orbm.radius = 0.075 * 0.72
	orbm.height = 0.075 * 2.6
	for i: int in range(8):
		var ang: float = float(i) * TAU / 8.0
		var cp := Vector3(cos(ang) * 1.34, 0.18, sin(ang) * 1.34)
		cup_st.append_from(cupm, 0, Transform3D(Basis.IDENTITY, cp))
		orb_st.append_from(orbm, 0, Transform3D(Basis.IDENTITY, cp + Vector3(0.0, 0.20, 0.0)))
	var cups_mi := MeshInstance3D.new()
	cups_mi.mesh = cup_st.commit()
	cups_mi.material_override = brass_mat
	cups_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	root.add_child(cups_mi)
	var orbs_mi := MeshInstance3D.new()
	orbs_mi.mesh = orb_st.commit()
	var fm := StandardMaterial3D.new()
	fm.albedo_color = Color(1.0, 0.78, 0.36)
	fm.emission_enabled = true
	fm.emission = Color(1.0, 0.54, 0.14) * 1.85
	orbs_mi.material_override = fm
	orbs_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	root.add_child(orbs_mi)

func _build_sculpted_war_table(_oak_mat: Material, _brass_mat: Material, _crimson_mat: Material, _stone_mat: Material) -> void:
	var tz: float = -2.2
	# Solid physics collider matching Blender-sculpted Gothic Oak War Table in keep_gothic_hall_kit.glb (zero primitive BoxMesh visuals!)
	var wt_body := StaticBody3D.new()
	wt_body.name = "WarTableSolidBody"
	wt_body.collision_layer = 1
	wt_body.position = Vector3(0.0, 0.56, tz)
	var wt_col := CollisionShape3D.new()
	var wt_box := BoxShape3D.new()
	wt_box.size = Vector3(4.9, 1.12, 2.9)
	wt_col.shape = wt_box
	wt_body.add_child(wt_col)
	add_child(wt_body)
	for lx: float in [-1.75, 1.75]:
		_add_contact_shadow(Vector3(lx, 0.022, tz), Vector2(1.25, 2.85), 0.52)

	# Carved Garamov Domain Topographic Relief Map + Miniature Realm Markers & Rolled Scrolls atop the Oak War Table!
	var map_mat := StandardMaterial3D.new()
	map_mat.albedo_color = Color(0.68, 0.61, 0.47)
	map_mat.roughness = 0.88
	_add_decor_box(Vector3(0.0, 1.135, tz), Vector3(3.35, 0.024, 1.75), map_mat)
	# Miniature carved alpine ridge & Blackthorne bastion relief pieces
	var ridge_m := StandardMaterial3D.new()
	ridge_m.albedo_color = Color(0.32, 0.30, 0.28)
	ridge_m.roughness = 0.90
	_add_decor_box(Vector3(-0.45, 1.19, tz - 0.18), Vector3(0.75, 0.09, 0.48), ridge_m)
	_add_decor_box(Vector3(0.55, 1.18, tz + 0.14), Vector3(0.62, 0.07, 0.42), ridge_m)
	_add_decor_box(Vector3(-0.35, 1.24, tz - 0.12), Vector3(0.24, 0.10, 0.22), _stone_mat)
	# Brass & crimson tactical army tokens + rolled parchment scrolls along table edge
	for tok_p: Vector3 in [Vector3(-0.85, 1.18, tz + 0.28), Vector3(0.22, 1.18, tz - 0.34), Vector3(0.95, 1.18, tz - 0.16)]:
		_add_decor_box(tok_p, Vector3(0.09, 0.09, 0.09), _crimson_mat)
	for tok_b: Vector3 in [Vector3(-0.18, 1.18, tz + 0.32), Vector3(0.62, 1.18, tz + 0.38)]:
		_add_decor_box(tok_b, Vector3(0.08, 0.11, 0.08), _brass_mat)
	_add_decor_box(Vector3(1.52, 1.155, tz + 0.56), Vector3(0.62, 0.05, 0.09), map_mat)
	_add_decor_box(Vector3(-1.48, 1.155, tz - 0.58), Vector3(0.54, 0.05, 0.09), map_mat)

	# Genuine CC0 Poly Haven Brass Candleholders grounded flush on War Table top (y=1.12)
	for cpos: Vector3 in [Vector3(-2.08, 1.12, tz + 1.02), Vector3(2.02, 1.12, tz - 0.98), Vector3(-2.02, 1.12, tz - 0.98)]:
		var candle_prop: Node3D = _load_glb_grounded("res://assets/models/props/prop_candle/prop_candle.gltf", 1.12, 0.004)
		if candle_prop != null:
			candle_prop.position = cpos
			_set_shadows_recursive(candle_prop, false)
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

	# Flanking crimson wall banners (carved House Garamov crossed-swords hearth crest comes from keep_gothic_hall_kit.glb!)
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
	hbox.size = Vector3(4.8, 2.8, 1.95)
	hcol.shape = hbox
	hearth_body.add_child(hcol)
	add_child(hearth_body)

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
		lg.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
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
	_hearth_light.shadow_enabled = false
	_hearth_light.position = Vector3(0.0, 2.0, -13.1)
	add_child(_hearth_light)

func _build_armory_rack(_oak_mat: Material, _brass_mat: Material, _dark_iron_mat: Material) -> void:
	# Solid collider tightly enveloping visual ArmoryPlinth & posts (x = 5.325..7.175, z = -1.825..1.825) so Eldar NEVER clips rack bars!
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
	_add_contact_shadow(Vector3(6.2, 0.008, 0.0), Vector2(1.25, 3.45), 0.52)

	# Mount actual 3D Blackthorne weapons visibly on the Armory Rack (with matte dark-iron/oak PBR on shield — never glowing white!)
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

	var lect_interact := _make_interact_prop("ArchiveLecternInteract", lp + Vector3(0.0, 1.0, 0.0), Vector3(1.8, 2.0, 1.8), "Consult Great Survey Archive (%d Records)" % Vault.story_cards.size(), func(_p: Node) -> void:
		Events.keep_mode_requested.emit(false)
		CampaignState.add_chronicle("Eldar consulted the Great Survey Archive lectern inside Blackthorne Keep.")
		Events.archive_requested.emit()
	)
	add_child(lect_interact)

func _build_vargan_companion() -> void:
	# Real sculpted Highland Wolf GLB resting visibly in clear foreground sightline beside the War Table & hearth glow!
	var root := Node3D.new()
	root.name = "VarganWolf3D"
	root.position = Vector3(-4.15, 0.0, -4.4)
	root.rotation_degrees.y = 32.0
	add_child(root)
	_vargan_node = root
	_add_contact_shadow(root.position, Vector2(1.45, 1.55), 0.62)

	var wolf_glb: Node3D = _load_glb_grounded("res://assets/models/characters/char_vargan_wolf.glb", 1.18, 0.0)
	if wolf_glb != null:
		wolf_glb.position = Vector3.ZERO
		_tint_node_materials(wolf_glb, Color(0.14, 0.14, 0.16), 0.90)
		root.add_child(wolf_glb)

	# Subtle warm hearth rim fill light illuminating Vargan's highland pelt silhouette
	var v_rim := OmniLight3D.new()
	v_rim.light_color = Color(1.0, 0.72, 0.42)
	v_rim.light_energy = 1.15
	v_rim.omni_range = 3.8
	v_rim.position = Vector3(0.65, 1.35, 0.75)
	root.add_child(v_rim)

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

	# Councilors gathered naturally around the Carved Oak War Table in authentic unhelmeted courtier attire!
	var npcs: Array = [
		["aliya_jamiyeva", "Aliya Jamiyeva", "Sovereign Consort", Vector3(-3.0, 0.0, -3.5), 24.0, "res://assets/models/characters/char_aliya_noble.glb", "", &"aliya_regal", Color(0.38, 0.16, 0.21), &"aliya"],
		["cedric_ravenshield", "Cedric Ravenshield", "Black Banner Marshal", Vector3(3.0, 0.0, -3.5), -24.0, "res://assets/models/characters/char_black_banner_infantry.glb", "wpn_black_banner_halberd", &"halberd_guard", Color(0.20, 0.22, 0.26), &"cedric"],
		["korvin_varga", "Korvin Varga", "Deep Reach Master Engineer", Vector3(-3.5, 0.0, -0.4), 48.0, "res://assets/models/characters/char_korvin_engineer.glb", "", &"councilor_formal", Color(0.30, 0.26, 0.21), &"korvin"],
		["alistair_penrose", "Lord Alistair Penrose", "House Chancellor", Vector3(3.5, 0.0, -0.2), -48.0, "res://assets/models/characters/char_alistair_chancellor.glb", "", &"councilor_formal", Color(0.26, 0.20, 0.15), &"alistair"]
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
		_vargan_node.scale.y = 1.0 + sin(t * 1.8) * 0.022 + absf(perk)
		if eldar != null and is_instance_valid(eldar):
			var to_eldar: Vector3 = eldar.global_position - _vargan_node.global_position
			to_eldar.y = 0.0
			var desired_yaw: float = atan2(to_eldar.x, to_eldar.z) if (to_eldar.length() < 5.0 or _vargan_greet_timer > 0.0) else deg_to_rad(32.0)
			_vargan_node.rotation.y = lerp_angle(_vargan_node.rotation.y, desired_yaw, 0.08)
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
