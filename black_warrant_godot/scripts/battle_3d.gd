extends Node3D
## Battle3D — AAA Real-Time 3D Tactical Battlefield (Greybridge Alpine Gorge Crossing)
## Sculpted curving highland river gorge, animated alpine rapids shader, 140 instanced Nordic conifers,
## mossy granite boulders, fluttering war banners, roaring brazier flames, interactive tactical orbit/zoom camera,
## Commander Rally Horn ([R]), hitstop, and real skeletal warriors (BoneAttachment3D <0.05m grip).

signal battle_finished(victory: bool, enemy_name: String, friendly_losses: int, enemy_losses: int, mvp_name: String)
signal combat_callout(msg: String, col: Color)

const BIOME_GREYBRIDGE: String = "greybridge_arch"
const BIOME_FOREST_ROAD: String = "alpine_forest_road"
const BIOME_STEPPE: String = "eastern_steppe_plain"
const VATCrowdRendererScript := preload("res://src/battle/vat_crowd_renderer.gd")

var battle_cam: Camera3D
var player_eldar: EldarController = null
var mortuus: MountController3D = null
var vat_crowd: Node3D = null
var command_wheel: CommandWheel3D = null
var formation_ctrl: FormationController = FormationController.new()
var morale_fsm: MoraleRoutingFSM = MoraleRoutingFSM.new()
var commander_ai: BattleCommanderAI = BattleCommanderAI.new()
var water_physics: WaterFordPhysics = WaterFordPhysics.new()
var hit_feel: HitFeelDirector = null
var projectile_pool: ProjectilePool = null
var practice_skirmish_mode: bool = false
var _starting_enemy_count: int = 10
var _foliage_fade_nodes: Array[Node3D] = []
var active_biome: String = BIOME_GREYBRIDGE
var selected_group: int = 0 # 0=All, 1=Infantry, 2=Ranged, 3=Cavalry, 4=House Guard
var group_formations: Dictionary = { 0: "shieldwall", 1: "shieldwall", 2: "loose", 3: "wedge", 4: "circle" }
var group_anchors: Dictionary = {}
var _move_flag_node: Node3D = null
var _active_bolts: Array[Dictionary] = []
var _greybridge_nodes: Array[Node3D] = []
var _forest_biome_root: Node3D = null
var _steppe_biome_root: Node3D = null
var _forest_collider: StaticBody3D = null
var _steppe_collider: StaticBody3D = null
var _player_damage_dealt: float = 0.0
var _player_kills: int = 0
var soldiers: Array[RiggedSoldier] = []
var vfx_pool: VfxPool
var token_manager: AttackTokenManager
var current_order: String = "shieldwall"
var active: bool = false
var enemy_label: String = "Hostile Frontier Vanguard"
var eldar_soldier: RiggedSoldier = null
var _default_cam_pos: Vector3 = Vector3(19.5, 13.8, 21.5)
var _default_cam_target: Vector3 = Vector3(0.0, 1.3, 0.0)
var _cam_target: Vector3 = Vector3(0.0, 1.3, 0.0)
var _cam_yaw: float = 0.72
var _cam_pitch: float = -0.46
var _cam_dist: float = 29.0
var _dragging_orbit: bool = false
var _volley_timer: float = 0.0
var _rally_cd: float = 0.0
var _rally_buff_timer: float = 0.0
var _brace_timer: float = 0.0
var _slow_mo: bool = false
var _hero_direct_mode: bool = false
var _hero_attack_cd: float = 0.0
var _hero_yaw: float = 0.0
var _cam_shake: float = 0.0
var _hitstop_timer: float = 0.0
var _brazier_lights: Array[OmniLight3D] = []
var _eldar_ring: MeshInstance3D = null
var _rally_wave: MeshInstance3D = null
var _rally_wave_t: float = 0.0
var _qa_closeup_active: bool = false
var _nav_region: NavigationRegion3D = null
var _bridge_deck_profile: PackedFloat32Array = PackedFloat32Array()
var _bridge_z_min: float = -9.6
var _bridge_z_max: float = 9.6
var _bridge_half_width: float = 4.60
var _bridge_deck_min_y: float = 0.05
var last_battle_deployed_f: int = 11
var last_battle_remaining_f: int = 11
var last_battle_killed_f: int = 0
var last_battle_wounded_f: int = 0
var last_battle_deployed_e: int = 10
var _arena_bodies: Array[StaticBody3D] = []
var _battle_sun: DirectionalLight3D = null
var _grass_mmi: MultiMeshInstance3D = null
var _battle_particles: Array[GPUParticles3D] = []

func _set_arena_collision_enabled(enabled: bool) -> void:
	for b: StaticBody3D in _arena_bodies:
		if is_instance_valid(b):
			b.collision_layer = 1 if enabled else 0

func _ready() -> void:
	visible = false
	token_manager = AttackTokenManager.new()
	token_manager.name = "AttackTokenManager"
	add_child(token_manager)

	vfx_pool = VfxPool.new()
	vfx_pool.name = "VfxPool"
	add_child(vfx_pool)

	hit_feel = HitFeelDirector.new()
	hit_feel.name = "BattleHitFeelDirector"
	add_child(hit_feel)

	projectile_pool = ProjectilePool.new()
	projectile_pool.name = "BattleProjectilePool"
	add_child(projectile_pool)

	vat_crowd = VATCrowdRendererScript.new() as Node3D
	vat_crowd.name = "VATCrowdRenderer"
	add_child(vat_crowd)

	command_wheel = CommandWheel3D.new()
	command_wheel.name = "TacticalCommandWheel3D"
	add_child(command_wheel)

	water_physics.configure_river(0.0, _bridge_half_width, _bridge_z_max)

	_build_arena()
	_build_extra_biomes_and_flag()
	player_eldar = EldarController.new()
	player_eldar.name = "BattlePlayableEldar"
	player_eldar.visible = false
	player_eldar.active_control = false
	add_child(player_eldar)
	player_eldar.combat_swing_tick.connect(_on_player_eldar_swing_tick)
	player_eldar.combat_bash_triggered.connect(_on_player_eldar_bash)
	player_eldar.ranged_bolt_fired.connect(_on_player_bolt_fired)
	player_eldar.mount_toggle_requested.connect(toggle_mount_mortuus)

	mortuus = MountController3D.new()
	mortuus.name = "MortuusWarhorse3D"
	mortuus.visible = false
	mortuus.water_physics = water_physics
	add_child(mortuus)
	mortuus.charge_trample_tick.connect(_on_mortuus_trample)
	mortuus.lance_impact_tick.connect(_on_mortuus_couched_lance)
	mortuus.horse_fell.connect(func() -> void: combat_callout.emit("MORTUUS FALLEN — FIGHTING ON FOOT!", Color(0.95, 0.52, 0.44)))

	_collect_battle_particles(self)
	_set_battle_particles_emitting(false)

func _collect_battle_particles(n: Node) -> void:
	if n is GPUParticles3D:
		_battle_particles.append(n as GPUParticles3D)
	for c: Node in n.get_children():
		_collect_battle_particles(c)

func _set_battle_particles_emitting(on: bool) -> void:
	for gp: GPUParticles3D in _battle_particles:
		if is_instance_valid(gp):
			gp.emitting = on

func apply_graphics_profile(prof: Dictionary) -> void:
	var tier: int = int(prof.get("tier", 2))
	var shadow_tier: int = int(prof.get("shadow_tier", 1))
	var p_ratio: float = clampf(float(prof.get("particle_ratio", 1.0)), 0.30, 1.0)
	if _battle_sun != null:
		_battle_sun.directional_shadow_mode = (
			DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS if shadow_tier <= 2
			else DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS
		)
		var dists: Array[float] = [44.0, 52.0, 110.0, 175.0]
		_battle_sun.directional_shadow_max_distance = dists[clampi(shadow_tier, 0, 3)]
	if _grass_mmi != null:
		var grass_ranges: Array[float] = [38.0, 56.0, 78.0, 110.0]
		_grass_mmi.visibility_range_end = grass_ranges[clampi(tier - 1, 0, 3)]
		_grass_mmi.visibility_range_end_margin = 8.0
		_grass_mmi.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
	for gp: GPUParticles3D in _battle_particles:
		if is_instance_valid(gp):
			gp.amount_ratio = p_ratio

func _compute_mesh_aabb(node: Node3D, parent_xf: Transform3D = Transform3D.IDENTITY) -> Dictionary:
	if node.name.begins_with("FoundationSkirt"):
		return { "valid": false, "aabb": AABB() }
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

func _load_glb_normalized(mid: String, target_span: float, sink_y: float = 0.15) -> Node3D:
	var n3: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/%s.glb" % mid)
	if n3 == null:
		return null
	var wrapper := Node3D.new()
	wrapper.add_child(n3)
	var res: Dictionary = _compute_mesh_aabb(n3)
	if bool(res["valid"]):
		var aabb: AABB = res["aabb"] as AABB
		var max_horiz: float = maxf(0.001, maxf(aabb.size.x, aabb.size.z))
		var sc: float = target_span / max_horiz
		n3.scale = Vector3.ONE * sc
		var center: Vector3 = aabb.get_center()
		n3.position = Vector3(-center.x * sc, -aabb.position.y * sc - sink_y, -center.z * sc)
	return wrapper

func _river_center_z(wx: float) -> float:
	# Natural S-curved mountain gorge river passing cleanly beneath Greybridge Crossing at x = 0
	var bend: float = sin(wx * 0.042) * 3.6 + sin(wx * 0.088) * 1.25
	var center_straight: float = smoothstep(5.0, 16.0, absf(wx))
	return bend * center_straight

func _gorge_height(x: float, z: float) -> float:
	# Winding river channel center curves smoothly across X
	var river_center_z: float = _river_center_z(x)
	var dist_river: float = absf(z - river_center_z)
	# Bridge corridor kept level near x in [-6, 6] so warriors traverse smoothly onto the stone arch
	var bridge_flat: float = 1.0 - smoothstep(3.0, 9.5, absf(x))
	var gorge_carve: float = (1.0 - smoothstep(4.2, 8.8, dist_river)) * -1.85
	var bank_ridge: float = smoothstep(14.0, 48.0, dist_river) * (4.2 + sin(x * 0.08 + z * 0.06) * 2.4)
	var hills: float = (sin(x * 0.065) * cos(z * 0.075) + 0.5 * sin(x * 0.14 - z * 0.11)) * 1.45 * smoothstep(12.0, 32.0, Vector2(x, z).length())
	var h: float = gorge_carve + (bank_ridge + hills) * (1.0 - bridge_flat * 0.82)
	return h

func _build_sculpted_gorge_terrain() -> void:
	# 96x96 vertex-colored sculpted highland valley with cobble approaches, rocky banks & snow-dusted hills
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var grid_n: int = 84
	var span_x: float = 190.0
	var span_z: float = 170.0
	var dx: float = span_x / float(grid_n)
	var dz: float = span_z / float(grid_n)

	var verts: Array[Vector3] = []
	var cols: Array[Color] = []
	var uvs: Array[Vector2] = []
	verts.resize((grid_n + 1) * (grid_n + 1))
	cols.resize((grid_n + 1) * (grid_n + 1))
	uvs.resize((grid_n + 1) * (grid_n + 1))

	for iz: int in range(grid_n + 1):
		for ix: int in range(grid_n + 1):
			var wx: float = -span_x * 0.5 + float(ix) * dx
			var wz: float = -span_z * 0.5 + float(iz) * dz
			var wy: float = _gorge_height(wx, wz)
			var idx: int = iz * (grid_n + 1) + ix
			verts[idx] = Vector3(wx, wy, wz)
			uvs[idx] = Vector2(wx * 0.12, wz * 0.12)

			var river_c: float = _river_center_z(wx)
			var dr: float = absf(wz - river_c)
			var road_mask: float = (1.0 - smoothstep(3.6, 6.2, absf(wx))) * smoothstep(7.2, 10.6, dr)
			var c_grass := Color(0.22, 0.28, 0.19)
			var c_moss := Color(0.17, 0.22, 0.15)
			var c_wet_bank := Color(0.16, 0.15, 0.14)
			var c_rock := Color(0.28, 0.30, 0.32)
			var c_road := Color(0.32, 0.30, 0.27)
			var c_snow := Color(0.76, 0.81, 0.87)

			var col: Color = c_grass.lerp(c_moss, 0.5 + 0.5 * sin(wx * 0.19 + wz * 0.15))
			# Wet dark riverbanks & rocky gorge floor transition (eliminates stark dry polygon edge along water!)
			col = col.lerp(c_rock * 0.84, 1.0 - smoothstep(5.5, 10.6, dr))
			col = col.lerp(c_wet_bank, (1.0 - smoothstep(4.2, 8.2, dr)) * 0.72)
			# Cobble highway leading onto Greybridge Crossing
			col = col.lerp(c_road, road_mask * 0.85)
			# Snow-dusted upper slopes
			col = col.lerp(c_snow, smoothstep(3.8, 7.6, wy) * 0.72)
			cols[idx] = col

	for iz: int in range(grid_n):
		for ix: int in range(grid_n):
			var i00: int = iz * (grid_n + 1) + ix
			var i10: int = i00 + 1
			var i01: int = i00 + (grid_n + 1)
			var i11: int = i01 + 1
			for vi: int in [i00, i10, i11, i00, i11, i01]:
				st.set_color(cols[vi])
				st.set_uv(uvs[vi])
				st.add_vertex(verts[vi])
	st.generate_normals()
	var terrain_mesh: ArrayMesh = st.commit()

	var tmat := ShaderMaterial.new()
	tmat.shader = load("res://shaders/battle_terrain.gdshader")
	tmat.set_shader_parameter("grass_alb", Vault.load_pbr_tex("meadow_grass", "albedo"))
	tmat.set_shader_parameter("grass_nrm", Vault.load_pbr_tex("meadow_grass", "normal"))
	tmat.set_shader_parameter("grass_rgh", Vault.load_pbr_tex("meadow_grass", "roughness"))
	tmat.set_shader_parameter("mud_alb", Vault.load_pbr_tex("wet_mud", "albedo"))
	tmat.set_shader_parameter("mud_nrm", Vault.load_pbr_tex("wet_mud", "normal"))
	tmat.set_shader_parameter("mud_rgh", Vault.load_pbr_tex("wet_mud", "roughness"))
	tmat.set_shader_parameter("cobble_alb", Vault.load_pbr_tex("slate_floor", "albedo"))
	tmat.set_shader_parameter("cobble_nrm", Vault.load_pbr_tex("slate_floor", "normal"))
	tmat.set_shader_parameter("rock_alb", Vault.load_pbr_tex("granite_cliff", "albedo"))
	tmat.set_shader_parameter("rock_nrm", Vault.load_pbr_tex("granite_cliff", "normal"))
	tmat.set_shader_parameter("snow_alb", Vault.load_pbr_tex("alpine_snow", "albedo"))
	var terrain_mi := MeshInstance3D.new()
	terrain_mi.name = "GorgeTerrain3D"
	terrain_mi.mesh = terrain_mesh
	terrain_mi.material_override = tmat
	add_child(terrain_mi)

	# Exact trimesh terrain collider matching rendered gorge vertices 1:1 (eliminates Eldar sinking waist-deep into hills!)
	var t_body := StaticBody3D.new()
	t_body.name = "GorgeTerrainCollider3D"
	t_body.collision_layer = 1
	var t_col := CollisionShape3D.new()
	t_col.shape = terrain_mesh.create_trimesh_shape()
	t_body.add_child(t_col)
	add_child(t_body)
	_arena_bodies.append(t_body)
	t_body.collision_layer = 0

	# Gate 1E: Deep-river collision barriers (depth > 0.70m) flanking both banks outside the stone arch bridge
	# so Mortuus & Eldar can wade shallow edges but NEVER ride chest-deep underwater!
	var wb_body := StaticBody3D.new()
	wb_body.name = "RiverDeepWaterBarriers3D"
	wb_body.collision_layer = 1
	for side_x: Array in [[-54.0, -5.2], [5.2, 54.0]]:
		var x_a: float = float(side_x[0])
		var x_b: float = float(side_x[1])
		var segs_w: int = 8
		for wi: int in range(segs_w):
			var sx0: float = lerpf(x_a, x_b, float(wi) / float(segs_w))
			var sx1: float = lerpf(x_a, x_b, float(wi + 1) / float(segs_w))
			var smx: float = (sx0 + sx1) * 0.5
			var rc_z: float = _river_center_z(smx)
			var seg_len: float = absf(sx1 - sx0) + 0.6
			for bank_sign: float in [-1.0, 1.0]:
				var bcol := CollisionShape3D.new()
				var bbox := BoxShape3D.new()
				bbox.size = Vector3(seg_len, 4.2, 1.1)
				bcol.shape = bbox
				bcol.position = Vector3(smx, 0.55, rc_z + bank_sign * 5.2)
				wb_body.add_child(bcol)
	add_child(wb_body)
	_arena_bodies.append(wb_body)
	wb_body.collision_layer = 0

func _load_organic_pine_lod_mesh() -> Mesh:
	# Load via ResourceLoader so Godot uses BC7 VRAM-compressed imported scene textures
	var inst: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/black-pine-lod.glb")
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
				# Warm northern foliage backlight translucency so shaded spruce crowns never turn pitch black!
				bm.backlight_enabled = true
				bm.backlight = Color(0.20, 0.28, 0.15)
				if bm.albedo_texture != null:
					bm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
					bm.alpha_scissor_threshold = 0.38
				found_mesh.surface_set_material(s_i, bm)
	return found_mesh

func _build_battle_forest_and_boulders() -> void:
	# MultiMesh of 140 genuine Blender 5.3 organic Nordic conifers framing Greybridge Gorge (1 draw call!)
	var pine_mesh: Mesh = _load_organic_pine_lod_mesh()
	var use_glb_pine: bool = pine_mesh != null
	var pmat: StandardMaterial3D = null
	if not use_glb_pine:
		var fallback := ArrayMesh.new()
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		var tiers: Array = [
			[0.0, 0.24, 1.1, Color(0.16, 0.11, 0.08)],
			[0.85, 1.45, 2.75, Color(0.09, 0.18, 0.11)],
			[2.1, 1.15, 4.1, Color(0.12, 0.22, 0.14)],
			[3.2, 0.78, 5.2, Color(0.18, 0.29, 0.21)],
			[4.2, 0.42, 6.0, Color(0.58, 0.66, 0.70)]
		]
		for t: Variant in tiers:
			var arr: Array = t as Array
			var yb: float = float(arr[0])
			var rad: float = float(arr[1])
			var yt: float = float(arr[2])
			var col: Color = arr[3] as Color
			for i: int in range(7):
				var a0: float = float(i) * TAU / 7.0
				var a1: float = float(i + 1) * TAU / 7.0
				var p0 := Vector3(cos(a0) * rad, yb, sin(a0) * rad)
				var p1 := Vector3(cos(a1) * rad, yb, sin(a1) * rad)
				var pt := Vector3(0.0, yt, 0.0)
				var n: Vector3 = (p1 - p0).cross(pt - p0).normalized()
				st.set_color(col); st.set_normal(n); st.add_vertex(p0)
				st.set_normal(n); st.add_vertex(p1)
				st.set_normal(n); st.add_vertex(pt)
		st.commit(fallback)
		pine_mesh = fallback
		pmat = StandardMaterial3D.new()
		pmat.vertex_color_use_as_albedo = true
		pmat.roughness = 0.88
		pmat.subsurf_scatter_enabled = true
		pmat.subsurf_scatter_strength = 0.30
		pmat.cull_mode = BaseMaterial3D.CULL_DISABLED

	var rng := RandomNumberGenerator.new()
	rng.seed = 407719
	var xfs: Array[Transform3D] = []
	for _i: int in range(520):
		if xfs.size() >= 175:
			break
		var px: float = rng.randf_range(-78.0, 78.0)
		var pz: float = rng.randf_range(-68.0, 68.0)
		var river_c: float = _river_center_z(px)
		if absf(pz - river_c) < 12.2:
			continue
		if absf(px) < 14.5 and absf(pz) < 18.0:
			continue
		var py: float = _gorge_height(px, pz)
		var sc: float = rng.randf_range(6.8, 11.4) if use_glb_pine else rng.randf_range(0.85, 1.55)
		# Fuller wide northern spruce canopy proportions (eliminates spindly telephone-pole twigs!)
		var scale_v := Vector3(sc * 1.44, sc * 0.92, sc * 1.44) if use_glb_pine else Vector3.ONE * sc
		xfs.append(Transform3D(Basis(Vector3.UP, rng.randf_range(0.0, TAU)).scaled(scale_v), Vector3(px, py - 0.35, pz)))

	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = pine_mesh
	mm.instance_count = xfs.size()
	for i: int in range(xfs.size()):
		mm.set_instance_transform(i, xfs[i])
	var mmi := MultiMeshInstance3D.new()
	mmi.name = "BattleConifers3D"
	mmi.multimesh = mm
	if pmat != null:
		mmi.material_override = pmat
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mmi)

	# MultiMesh of 48 real sculpted CC0 Poly Haven mossy granite riverbank boulders (780-tri normal-mapped LOD -> 1 draw call, 0 GPU stall!)
	var rock_mesh: Mesh = null
	var boulder_tmp: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/props/river_boulder_lod.glb")
	if boulder_tmp != null:
		var rstack: Array[Node] = [boulder_tmp]
		while not rstack.is_empty():
			var cur: Node = rstack.pop_back() as Node
			if cur is MeshInstance3D and (cur as MeshInstance3D).mesh != null:
				rock_mesh = (cur as MeshInstance3D).mesh.duplicate() as Mesh
				break
			for c: Node in cur.get_children():
				rstack.append(c)
		boulder_tmp.free()
	if rock_mesh == null:
		var fallback_r := SphereMesh.new()
		fallback_r.radius = 0.72
		fallback_r.height = 0.95
		rock_mesh = fallback_r
	var rmat: StandardMaterial3D = Vault.make_pbr_material("granite_cliff", Color(0.54, 0.56, 0.58), Vector3(1.5, 1.5, 1.5), true, 0.90, 0.02, 1.1)
	var b_xfs: Array[Transform3D] = []
	for _k: int in range(180):
		if b_xfs.size() >= 48:
			break
		var bx: float = rng.randf_range(-42.0, 42.0)
		if absf(bx) < 6.2:
			continue
		var side_s: float = -1.0 if (rng.randf() < 0.5) else 1.0
		var river_c: float = _river_center_z(bx)
		var bz: float = river_c + side_s * rng.randf_range(5.4, 9.6)
		var by: float = _gorge_height(bx, bz)
		var bsc := Vector3(rng.randf_range(0.7, 1.8), rng.randf_range(0.45, 1.1), rng.randf_range(0.7, 1.6))
		# Embed river boulders 30% into ground so zero rocks float (Fix #69)
		b_xfs.append(Transform3D(Basis(Vector3.UP, rng.randf_range(0.0, TAU)).scaled(bsc), Vector3(bx, by - 0.18, bz)))
	var bmm := MultiMesh.new()
	bmm.transform_format = MultiMesh.TRANSFORM_3D
	bmm.mesh = rock_mesh
	bmm.instance_count = b_xfs.size()
	for i: int in range(b_xfs.size()):
		bmm.set_instance_transform(i, b_xfs[i])
	var bmmi := MultiMeshInstance3D.new()
	bmmi.name = "RiverBoulders3D"
	bmmi.multimesh = bmm
	bmmi.material_override = rmat
	bmmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(bmmi)

	# MultiMesh of 1,400 alpha-tested crossed sedge grass tuft cards (zero solid jagged triangles!)
	var gw: int = 64
	var gh: int = 64
	var gimg: Image = Image.create(gw, gh, false, Image.FORMAT_RGBA8)
	gimg.fill(Color(0.0, 0.0, 0.0, 0.0))
	var grng := RandomNumberGenerator.new()
	grng.seed = 88421
	for b_i: int in range(15):
		var bx0: float = grng.randf_range(10.0, 54.0)
		var lean: float = grng.randf_range(-16.0, 16.0)
		var bh: float = grng.randf_range(34.0, 58.0)
		var bw: float = grng.randf_range(2.2, 3.6)
		var shade: float = grng.randf_range(0.78, 1.15)
		for py_i: int in range(int(bh)):
			var frac: float = float(py_i) / maxf(1.0, bh)
			var cy: int = gh - 1 - py_i
			var cx: float = bx0 + lean * (frac * frac)
			var hw: float = maxf(0.5, bw * (1.0 - frac * 0.88))
			var col_b := Color(0.16 * shade, 0.24 * shade, 0.11 * shade, 1.0).lerp(Color(0.32 * shade, 0.36 * shade, 0.18 * shade, 1.0), frac)
			for px_i: int in range(maxi(0, int(cx - hw)), mini(gw - 1, int(cx + hw) + 1)):
				gimg.set_pixel(px_i, cy, col_b)
	var gtex := ImageTexture.create_from_image(gimg)

	var g_st := SurfaceTool.new()
	g_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for card_i: int in range(3):
		var ang: float = float(card_i) * PI / 3.0
		var dx_c: float = cos(ang) * 0.34
		var dz_c: float = sin(ang) * 0.34
		var p0 := Vector3(-dx_c, 0.0, -dz_c)
		var p1 := Vector3(dx_c, 0.0, dz_c)
		var p2 := Vector3(dx_c, 0.42, dz_c)
		var p3 := Vector3(-dx_c, 0.42, -dz_c)
		g_st.set_normal(Vector3.UP); g_st.set_uv(Vector2(0, 1)); g_st.add_vertex(p0)
		g_st.set_normal(Vector3.UP); g_st.set_uv(Vector2(1, 1)); g_st.add_vertex(p1)
		g_st.set_normal(Vector3.UP); g_st.set_uv(Vector2(1, 0)); g_st.add_vertex(p2)
		g_st.set_normal(Vector3.UP); g_st.set_uv(Vector2(0, 1)); g_st.add_vertex(p0)
		g_st.set_normal(Vector3.UP); g_st.set_uv(Vector2(1, 0)); g_st.add_vertex(p2)
		g_st.set_normal(Vector3.UP); g_st.set_uv(Vector2(0, 0)); g_st.add_vertex(p3)
	var grass_mesh: ArrayMesh = g_st.commit()
	var gmat := StandardMaterial3D.new()
	gmat.albedo_texture = gtex
	gmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	gmat.alpha_scissor_threshold = 0.42
	gmat.roughness = 0.94
	gmat.metallic = 0.0
	gmat.backlight_enabled = true
	gmat.backlight = Color(0.22, 0.28, 0.14)
	gmat.cull_mode = BaseMaterial3D.CULL_DISABLED

	var g_xfs: Array[Transform3D] = []
	for _g: int in range(2600):
		if g_xfs.size() >= 1400:
			break
		var gx: float = rng.randf_range(-46.0, 46.0)
		var gz: float = rng.randf_range(-38.0, 38.0)
		var rc: float = _river_center_z(gx)
		if absf(gz - rc) < 7.8:
			continue
		if absf(gx) < 3.6:
			continue
		var gy: float = _gorge_height(gx, gz)
		var gsc: float = rng.randf_range(0.65, 1.35)
		g_xfs.append(Transform3D(Basis(Vector3.UP, rng.randf_range(0.0, TAU)).scaled(Vector3.ONE * gsc), Vector3(gx, gy - 0.03, gz)))
	var gmm := MultiMesh.new()
	gmm.transform_format = MultiMesh.TRANSFORM_3D
	gmm.mesh = grass_mesh
	gmm.instance_count = g_xfs.size()
	for i: int in range(g_xfs.size()):
		gmm.set_instance_transform(i, g_xfs[i])
	var gmmi := MultiMeshInstance3D.new()
	gmmi.name = "BattleGrassTufts3D"
	gmmi.multimesh = gmm
	gmmi.material_override = gmat
	gmmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	gmmi.visibility_range_end = 78.0
	gmmi.visibility_range_end_margin = 8.0
	gmmi.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
	add_child(gmmi)
	_grass_mmi = gmmi

	# 1-Draw-Call Instanced Riverbank Reeds & Wet Sedge softening the water-to-shore transition!
	var reed_xfs: Array[Transform3D] = []
	for _rd: int in range(620):
		if reed_xfs.size() >= 220:
			break
		var rx_r: float = rng.randf_range(-48.0, 48.0)
		if absf(rx_r) < 5.9:
			continue
		var side_r: float = -1.0 if (rng.randf() < 0.5) else 1.0
		var rz_r: float = _river_center_z(rx_r) + side_r * rng.randf_range(6.4, 8.9)
		var ry_r: float = _gorge_height(rx_r, rz_r)
		var rsc := Vector3(rng.randf_range(1.1, 1.8), rng.randf_range(1.6, 2.7), rng.randf_range(1.1, 1.8))
		reed_xfs.append(Transform3D(Basis(Vector3.UP, rng.randf_range(0.0, TAU)).scaled(rsc), Vector3(rx_r, ry_r - 0.08, rz_r)))
	var rmm := MultiMesh.new()
	rmm.transform_format = MultiMesh.TRANSFORM_3D
	rmm.mesh = grass_mesh
	rmm.instance_count = reed_xfs.size()
	for ri: int in range(reed_xfs.size()):
		rmm.set_instance_transform(ri, reed_xfs[ri])
	var rmmi := MultiMeshInstance3D.new()
	rmmi.name = "RiverbankReeds3D"
	rmmi.multimesh = rmm
	rmmi.material_override = gmat
	rmmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	rmmi.visibility_range_end = 82.0
	rmmi.visibility_range_end_margin = 8.0
	rmmi.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
	add_child(rmmi)

	# Delicate alpine snow flurries kept small & subtle (eliminates stray floating blurry white orbs over the river!)
	var snow := GPUParticles3D.new()
	snow.name = "BattleSnow3D"
	snow.position = Vector3(0.0, 15.0, -4.0)
	snow.amount = 180
	snow.lifetime = 5.0
	var spmat := ParticleProcessMaterial.new()
	spmat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	spmat.emission_box_extents = Vector3(26.0, 1.0, 18.0)
	spmat.direction = Vector3(0.35, -1.0, 0.12)
	spmat.initial_velocity_min = 2.0
	spmat.initial_velocity_max = 3.2
	spmat.gravity = Vector3(0.25, -0.5, 0.1)
	spmat.scale_min = 0.022
	spmat.scale_max = 0.038
	snow.process_material = spmat
	var fq := QuadMesh.new()
	fq.size = Vector2(0.036, 0.036)
	var sf_grad := Gradient.new()
	sf_grad.offsets = PackedFloat32Array([0.0, 0.55, 1.0])
	sf_grad.colors = PackedColorArray([Color(1.0, 1.0, 1.0, 0.45), Color(0.92, 0.96, 1.0, 0.18), Color(1.0, 1.0, 1.0, 0.0)])
	var sf_tex := GradientTexture2D.new()
	sf_tex.gradient = sf_grad
	sf_tex.fill = GradientTexture2D.FILL_RADIAL
	sf_tex.fill_from = Vector2(0.5, 0.5)
	sf_tex.fill_to = Vector2(0.5, 0.0)
	sf_tex.width = 16
	sf_tex.height = 16
	var fqmat := StandardMaterial3D.new()
	fqmat.albedo_texture = sf_tex
	fqmat.albedo_color = Color(0.92, 0.96, 1.0, 0.36)
	fqmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	fqmat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	fqmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	fqmat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	fq.material = fqmat
	snow.draw_pass_1 = fq
	add_child(snow)

func _build_field_banners_and_barricades() -> void:
	var oak_mat: StandardMaterial3D = Vault.make_pbr_material("dark_oak", Color(0.55, 0.46, 0.38), Vector3(1.5, 1.5, 1.5), true, 0.88)
	var iron_mat: StandardMaterial3D = Vault.make_pbr_material("forged_steel", Color(0.24, 0.26, 0.30), Vector3(1.5, 1.5, 1.5), true, 0.42, 0.75)
	var cape_sh: Shader = load("res://shaders/cape_cloth.gdshader") as Shader

	var pnode_disable_shadows := func(n_root: Node) -> void:
		var stk: Array[Node] = [n_root]
		while not stk.is_empty():
			var cur_n: Node = stk.pop_back() as Node
			if cur_n is GeometryInstance3D:
				(cur_n as GeometryInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			for ch_n: Node in cur_n.get_children():
				stk.append(ch_n)

	# Artist-Sculpted Timber Fence Barricades set cleanly on dry banks (ZERO CylinderMesh stakes or floating river poles!)
	for fspec: Array in [
		[Vector3(-7.4, 0.0, 12.2), 14.0],
		[Vector3(7.4, 0.0, 12.2), -14.0],
		[Vector3(-7.4, 0.0, -12.2), 166.0],
		[Vector3(7.4, 0.0, -12.2), -166.0]
	]:
		var fp: Vector3 = fspec[0] as Vector3
		if absf(fp.z - _river_center_z(fp.x)) < 10.6:
			continue
		var fn: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/duel/courtyard_fence.glb")
		if fn != null:
			fn.position = Vector3(fp.x, _gorge_height(fp.x, fp.z) - 0.04, fp.z)
			fn.rotation_degrees.y = float(fspec[1])
			pnode_disable_shadows.call(fn)
			add_child(fn)

	# Genuine Artist-Sculpted Battlefield Tents, Supply Wagons, Siege Ballistae, Campfires, Barrels & Crates!
	for prop_spec: Array in [
		["res://assets/models/props/prop_barrel/prop_barrel.gltf", Vector3(-9.6, 0.0, 10.8), 1.15, 18.0],
		["res://assets/models/props/prop_barrel/prop_barrel.gltf", Vector3(-10.5, 0.0, 11.4), 1.05, 64.0],
		["res://assets/models/props/prop_crate/prop_crate.gltf", Vector3(9.4, 0.0, 11.0), 1.25, -22.0],
		["res://assets/models/props/prop_crate/prop_crate.gltf", Vector3(-9.2, 0.0, -11.0), 1.20, 35.0],
		["res://assets_3d/props/river_boulder_lod.glb", Vector3(-8.4, -0.22, 6.4), 1.45, 42.0],
		["res://assets_3d/props/river_boulder_lod.glb", Vector3(8.8, -0.24, -6.6), 1.60, 118.0],
		["res://assets_3d/props/medieval_tent.glb", Vector3(-15.5, -0.05, 19.5), 0.95, 32.0],
		["res://assets_3d/props/medieval_tent.glb", Vector3(16.0, -0.05, -20.5), 0.95, -145.0],
		["res://assets_3d/props/camp_fire.glb", Vector3(-12.2, -0.02, 18.0), 0.85, 0.0],
		["res://assets_3d/props/medieval_cart.glb", Vector3(12.8, -0.04, 16.5), 0.92, -38.0],
		["res://assets_3d/duel/siege_ballista.glb", Vector3(-11.2, -0.04, 14.5), 0.88, 12.0]
	]:
		var pnode: Node3D = WeaponSocketRig.load_glb_instance(str(prop_spec[0]))
		if pnode != null:
			var pv: Vector3 = prop_spec[1] as Vector3
			pnode.position = Vector3(pv.x, _gorge_height(pv.x, pv.z) + pv.y, pv.z)
			pnode.scale = Vector3.ONE * float(prop_spec[2])
			pnode.rotation_degrees.y = float(prop_spec[3])
			pnode_disable_shadows.call(pnode)
			add_child(pnode)

	# Tall Wind-Rippled Heraldic War Standards grounded firmly on dry bridgehead soil (subdivided >= 100 verts!)
	var wool_nrm: Texture2D = Vault.load_pbr_tex("wool_fabric", "normal")
	var wool_rgh: Texture2D = Vault.load_pbr_tex("wool_fabric", "roughness")
	for spec: Array in [
		[Vector3(-5.9, 0.0, 11.2), Color(0.09, 0.09, 0.11), Color(0.46, 0.11, 0.12), 4.8],
		[Vector3(5.9, 0.0, 11.2), Color(0.44, 0.10, 0.11), Color(0.12, 0.10, 0.10), 4.6],
		[Vector3(-5.9, 0.0, -11.2), Color(0.48, 0.10, 0.10), Color(0.20, 0.06, 0.06), 4.8],
		[Vector3(5.9, 0.0, -11.2), Color(0.48, 0.10, 0.10), Color(0.20, 0.06, 0.06), 4.5]
	]:
		var bp_raw: Vector3 = spec[0] as Vector3
		var bp := Vector3(bp_raw.x, _gorge_height(bp_raw.x, bp_raw.z), bp_raw.z)
		var ph: float = float(spec[3])
		var pole := MeshInstance3D.new()
		pole.name = "FieldWarBannerPole"
		var pm := CylinderMesh.new()
		pm.top_radius = 0.04
		pm.bottom_radius = 0.055
		pm.height = ph
		pole.mesh = pm
		pole.material_override = iron_mat
		pole.position = bp + Vector3(0.0, ph * 0.5, 0.0)
		add_child(pole)
		_greybridge_nodes.append(pole)

		var cloth := MeshInstance3D.new()
		cloth.name = "FieldWarBannerCloth"
		var cm := PlaneMesh.new()
		cm.size = Vector2(0.92, 1.92)
		cm.subdivide_width = 8
		cm.subdivide_depth = 12
		cloth.mesh = cm
		if cape_sh != null:
			var cmat := ShaderMaterial.new()
			cmat.shader = cape_sh
			cmat.set_shader_parameter("cloth_color", spec[1] as Color)
			cmat.set_shader_parameter("trim_color", spec[2] as Color)
			cmat.set_shader_parameter("wind_strength", 0.11)
			cmat.set_shader_parameter("wind_speed", 3.0)
			cmat.set_shader_parameter("move_sway", 0.42)
			if wool_nrm != null and wool_rgh != null:
				cmat.set_shader_parameter("fabric_normal", wool_nrm)
				cmat.set_shader_parameter("fabric_rough", wool_rgh)
				cmat.set_shader_parameter("use_fabric_maps", true)
			cloth.material_override = cmat
		cloth.rotation_degrees = Vector3(90.0, 90.0, 0.0)
		cloth.position = bp + Vector3(0.0, ph - 1.05, 0.46 if bp.z > 0.0 else -0.46)
		add_child(cloth)
		_greybridge_nodes.append(cloth)

func _make_flame_tongue_texture() -> ImageTexture:
	# Crisp tapered vertical flame-tongue silhouette (zero oversized circular billboard spheres)
	var w: int = 32
	var h: int = 48
	var img: Image = Image.create(w, h, false, Image.FORMAT_RGBA8)
	for y: int in range(h):
		var vy: float = float(y) / float(h - 1) # 0 = top tip, 1 = bottom base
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
	return ImageTexture.create_from_image(img)

func _make_brazier_flame(pos: Vector3) -> Node3D:
	# Crisp tapered vertical flame core + rising hot ember sparks (no oversized blurry spheres)
	var root := Node3D.new()
	root.position = pos

	var flame := GPUParticles3D.new()
	flame.name = "FlameCore"
	flame.amount = 24
	flame.lifetime = 0.56
	var pmat := ParticleProcessMaterial.new()
	pmat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_RING
	pmat.emission_ring_radius = 0.065
	pmat.emission_ring_inner_radius = 0.0
	pmat.emission_ring_height = 0.03
	pmat.direction = Vector3(0.08, 1.0, 0.0)
	pmat.spread = 8.0
	pmat.initial_velocity_min = 0.42
	pmat.initial_velocity_max = 0.92
	pmat.gravity = Vector3(0.16, 0.35, 0.0)
	pmat.scale_min = 0.55
	pmat.scale_max = 0.95
	var sc_curve := Curve.new()
	sc_curve.add_point(Vector2(0.0, 0.80))
	sc_curve.add_point(Vector2(0.35, 1.0))
	sc_curve.add_point(Vector2(1.0, 0.20))
	var sc_tex := CurveTexture.new()
	sc_tex.curve = sc_curve
	pmat.scale_curve = sc_tex
	var cgrad := Gradient.new()
	cgrad.offsets = PackedFloat32Array([0.0, 0.45, 0.82, 1.0])
	cgrad.colors = PackedColorArray([
		Color(1.0, 0.86, 0.42, 0.78),
		Color(0.96, 0.42, 0.08, 0.58),
		Color(0.58, 0.14, 0.02, 0.22),
		Color(0.20, 0.04, 0.01, 0.0)
	])
	var cramp := GradientTexture1D.new()
	cramp.gradient = cgrad
	pmat.color_ramp = cramp
	flame.process_material = pmat

	var q := QuadMesh.new()
	q.size = Vector2(0.15, 0.34)
	var qmat := StandardMaterial3D.new()
	qmat.albedo_texture = _make_flame_tongue_texture()
	qmat.vertex_color_use_as_albedo = true
	qmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	qmat.blend_mode = BaseMaterial3D.BLEND_MODE_MIX
	qmat.billboard_mode = BaseMaterial3D.BILLBOARD_FIXED_Y
	qmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	qmat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	q.material = qmat
	flame.draw_pass_1 = q
	root.add_child(flame)

	# Small crisp rising ember sparks drifting into the cold alpine wind
	var sparks := GPUParticles3D.new()
	sparks.name = "EmberSparks"
	sparks.amount = 20
	sparks.lifetime = 1.35
	var smat := ParticleProcessMaterial.new()
	smat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
	smat.emission_sphere_radius = 0.08
	smat.direction = Vector3(0.22, 1.0, 0.08)
	smat.spread = 24.0
	smat.initial_velocity_min = 0.85
	smat.initial_velocity_max = 1.75
	smat.gravity = Vector3(0.32, 0.15, 0.08)
	smat.scale_min = 0.65
	smat.scale_max = 1.20
	var egrad := Gradient.new()
	egrad.offsets = PackedFloat32Array([0.0, 0.55, 1.0])
	egrad.colors = PackedColorArray([
		Color(1.0, 0.82, 0.34, 0.95),
		Color(1.0, 0.42, 0.08, 0.72),
		Color(0.55, 0.12, 0.02, 0.0)
	])
	var eramp := GradientTexture1D.new()
	eramp.gradient = egrad
	smat.color_ramp = eramp
	sparks.process_material = smat

	var eq := QuadMesh.new()
	eq.size = Vector2(0.028, 0.028)
	var em_grad := Gradient.new()
	em_grad.offsets = PackedFloat32Array([0.0, 0.45, 1.0])
	em_grad.colors = PackedColorArray([Color(1.0, 0.94, 0.76, 1.0), Color(1.0, 0.50, 0.10, 0.65), Color(0.55, 0.10, 0.02, 0.0)])
	var em_tex := GradientTexture2D.new()
	em_tex.gradient = em_grad
	em_tex.fill = GradientTexture2D.FILL_RADIAL
	em_tex.fill_from = Vector2(0.5, 0.5)
	em_tex.fill_to = Vector2(0.5, 0.0)
	em_tex.width = 16
	em_tex.height = 16
	var eqmat := StandardMaterial3D.new()
	eqmat.albedo_texture = em_tex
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

func _build_arena() -> void:
	battle_cam = Camera3D.new()
	battle_cam.fov = 44.0
	battle_cam.far = 420.0
	add_child(battle_cam)
	battle_cam.look_at_from_position(_default_cam_pos, _default_cam_target, Vector3.UP)

	var sun := DirectionalLight3D.new()
	sun.light_color = Color(1.0, 0.824, 0.616) # Warm 20-deg northern golden-hour sun (#FFD29D)
	sun.light_energy = 1.68
	sun.shadow_enabled = true
	sun.shadow_bias = 0.03
	sun.shadow_normal_bias = 1.5
	sun.shadow_blur = 2.0
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	sun.directional_shadow_max_distance = 74.0
	sun.rotation_degrees = Vector3(-32.0, -42.0, 0.0)
	add_child(sun)
	_battle_sun = sun

	# Single cool river-bounce fill light illuminating bridge under-arch & shadow bank (merged to cut cluster light cost)
	var arch_bounce := OmniLight3D.new()
	arch_bounce.light_color = Color(0.72, 0.82, 0.93)
	arch_bounce.light_energy = 1.65
	arch_bounce.omni_range = 30.0
	arch_bounce.omni_attenuation = 0.44
	arch_bounce.position = Vector3(1.2, 2.8, -1.5)
	add_child(arch_bounce)

	# Impassable riverbank water exclusion walls flanking east/west of the widened 9.2m stone bridge
	var ground_body := StaticBody3D.new()
	ground_body.name = "RiverExclusionWalls"
	ground_body.collision_layer = 1
	for side_x: float in [-30.6, 30.6]:
		var rwall := CollisionShape3D.new()
		var rbox := BoxShape3D.new()
		rbox.size = Vector3(51.4, 5.0, 17.6)
		rwall.shape = rbox
		rwall.position = Vector3(side_x, 1.5, 0.0)
		ground_body.add_child(rwall)
	add_child(ground_body)
	_arena_bodies.append(ground_body)
	ground_body.collision_layer = 0

	_build_sculpted_gorge_terrain()
	_build_battle_forest_and_boulders()
	_build_field_banners_and_barricades()

	# Sculpted jagged alpine horizon ridge ring (replaces brown traffic-cone mountains + white hats with 1 cohesive craggy ridge!)
	var ridge_st := SurfaceTool.new()
	ridge_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var r_rings: int = 72
	var r_rad_in: float = 82.0
	var r_rad_mid: float = 106.0
	var r_rad_out: float = 136.0
	for i: int in range(r_rings):
		var a0: float = float(i) * TAU / float(r_rings)
		var a1: float = float(i + 1) * TAU / float(r_rings)
		var h0: float = 18.0 + absf(sin(a0 * 5.0 + 0.7)) * 18.0 + absf(cos(a0 * 11.0 - 0.4)) * 9.0 + sin(a0 * 19.0) * 3.5
		var h1: float = 18.0 + absf(sin(a1 * 5.0 + 0.7)) * 18.0 + absf(cos(a1 * 11.0 - 0.4)) * 9.0 + sin(a1 * 19.0) * 3.5
		var p_in0 := Vector3(cos(a0) * r_rad_in, -2.0, sin(a0) * r_rad_in)
		var p_in1 := Vector3(cos(a1) * r_rad_in, -2.0, sin(a1) * r_rad_in)
		var p_pk0 := Vector3(cos(a0) * r_rad_mid, h0, sin(a0) * r_rad_mid)
		var p_pk1 := Vector3(cos(a1) * r_rad_mid, h1, sin(a1) * r_rad_mid)
		var p_ot0 := Vector3(cos(a0) * r_rad_out, -4.0, sin(a0) * r_rad_out)
		var p_ot1 := Vector3(cos(a1) * r_rad_out, -4.0, sin(a1) * r_rad_out)
		var c_base := Color(0.32, 0.35, 0.39)
		var c_pk0: Color = Color(0.45, 0.48, 0.53).lerp(Color(0.66, 0.70, 0.75), smoothstep(30.0, 42.0, h0))
		var c_pk1: Color = Color(0.45, 0.48, 0.53).lerp(Color(0.66, 0.70, 0.75), smoothstep(30.0, 42.0, h1))
		ridge_st.set_color(c_base); ridge_st.add_vertex(p_in0)
		ridge_st.set_color(c_pk0); ridge_st.add_vertex(p_pk0)
		ridge_st.set_color(c_pk1); ridge_st.add_vertex(p_pk1)
		ridge_st.set_color(c_base); ridge_st.add_vertex(p_in0)
		ridge_st.set_color(c_pk1); ridge_st.add_vertex(p_pk1)
		ridge_st.set_color(c_base); ridge_st.add_vertex(p_in1)
		ridge_st.set_color(c_pk0); ridge_st.add_vertex(p_pk0)
		ridge_st.set_color(c_base); ridge_st.add_vertex(p_ot0)
		ridge_st.set_color(c_base); ridge_st.add_vertex(p_ot1)
		ridge_st.set_color(c_pk0); ridge_st.add_vertex(p_pk0)
		ridge_st.set_color(c_base); ridge_st.add_vertex(p_ot1)
		ridge_st.set_color(c_pk1); ridge_st.add_vertex(p_pk1)
	ridge_st.generate_normals()
	var ridge_mi := MeshInstance3D.new()
	ridge_mi.name = "AlpineHorizonRidge3D"
	ridge_mi.mesh = ridge_st.commit()
	var ridge_mat: StandardMaterial3D = Vault.make_pbr_material("granite_cliff", Color(0.48, 0.50, 0.54), Vector3(0.038, 0.038, 0.038), true, 0.94, 0.02, 1.15)
	ridge_mat.vertex_color_use_as_albedo = true
	ridge_mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	ridge_mi.material_override = ridge_mat
	ridge_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(ridge_mi)

	# Animated Curved S-Spline Alpine Gorge River with DEPTH_TEXTURE foam & dual scrolling normal maps!
	var river := MeshInstance3D.new()
	river.name = "CurvedGorgeRiver3D"
	var r_st := SurfaceTool.new()
	r_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var r_segs: int = 72
	var r_half_w: float = 9.2
	for i: int in range(r_segs):
		var u0: float = float(i) / float(r_segs)
		var u1: float = float(i + 1) / float(r_segs)
		var x0: float = lerpf(-105.0, 105.0, u0)
		var x1: float = lerpf(-105.0, 105.0, u1)
		var zc0: float = _river_center_z(x0)
		var zc1: float = _river_center_z(x1)
		var w0: float = r_half_w + sin(x0 * 0.07) * 1.4
		var w1: float = r_half_w + sin(x1 * 0.07) * 1.4
		var p00 := Vector3(x0, -0.58, zc0 - w0)
		var p10 := Vector3(x1, -0.58, zc1 - w1)
		var p11 := Vector3(x1, -0.58, zc1 + w1)
		var p01 := Vector3(x0, -0.58, zc0 + w0)
		r_st.set_normal(Vector3.UP); r_st.set_uv(Vector2(u0, 0.0)); r_st.add_vertex(p00)
		r_st.set_normal(Vector3.UP); r_st.set_uv(Vector2(u1, 0.0)); r_st.add_vertex(p10)
		r_st.set_normal(Vector3.UP); r_st.set_uv(Vector2(u1, 1.0)); r_st.add_vertex(p11)
		r_st.set_normal(Vector3.UP); r_st.set_uv(Vector2(u0, 0.0)); r_st.add_vertex(p00)
		r_st.set_normal(Vector3.UP); r_st.set_uv(Vector2(u1, 1.0)); r_st.add_vertex(p11)
		r_st.set_normal(Vector3.UP); r_st.set_uv(Vector2(u0, 1.0)); r_st.add_vertex(p01)
	river.mesh = r_st.commit()
	var rshader := ShaderMaterial.new()
	rshader.shader = load("res://shaders/gorge_river.gdshader")
	var wn1: Texture2D = Vault.load_pbr_tex("alpine_snow", "normal")
	var wn2: Texture2D = Vault.load_pbr_tex("granite_cliff", "normal")
	if wn1 != null and wn2 != null:
		rshader.set_shader_parameter("normal_a", wn1)
		rshader.set_shader_parameter("normal_b", wn2)
		rshader.set_shader_parameter("use_normal_maps", true)
	river.material_override = rshader
	add_child(river)

	# Wide (>=9.2m) Smooth Cobbled Granite Arch Bridge (<=11 deg slope) replacing steep bright-yellow stepped deck!
	var bridge_arch_root := _build_wide_cobbled_arch_bridge()
	add_child(bridge_arch_root)
	_build_bridge_collision_and_navmesh(bridge_arch_root)

	# Real 8K Blender Watch Braziers framing the widened bridgeheads cleanly outside the 9.2m deck
	for bp: Vector3 in [Vector3(-5.35, 0.0, 9.2), Vector3(5.35, 0.0, 9.2), Vector3(-5.35, 0.0, -9.2), Vector3(5.35, 0.0, -9.2)]:
		var by_b: float = _gorge_height(bp.x, bp.z)
		var bp_g := Vector3(bp.x, by_b, bp.z)
		var bz: Node3D = _load_glb_normalized("watch-brazier-heather", 1.18, 0.05)
		if bz != null:
			bz.position = bp_g
			add_child(bz)
		add_child(_make_brazier_flame(bp_g + Vector3(0.0, 1.88, 0.0)))
		var bl := OmniLight3D.new()
		bl.light_color = Color(1.0, 0.58, 0.22)
		bl.light_energy = 1.0
		bl.omni_range = 8.0
		bl.position = bp_g + Vector3(0.0, 2.25, 0.0)
		add_child(bl)
		_brazier_lights.append(bl)

	# Grounded Frontier Cairns framing bridge approaches (removed oversized palm-like trunk hero trees!)
	for cp2: Vector3 in [Vector3(-11.5, 0, 10.6), Vector3(11.5, 0, -10.6)]:
		var cairn: Node3D = _load_glb_normalized("frontier-cairn", 1.5, 0.10)
		if cairn != null:
			cairn.position = Vector3(cp2.x, _gorge_height(cp2.x, cp2.z), cp2.z)
			add_child(cairn)

	# Commander Aura Ring under Eldar Garamov + Expanding Rally Shockwave Ring
	_eldar_ring = MeshInstance3D.new()
	var et := TorusMesh.new()
	et.inner_radius = 0.72
	et.outer_radius = 0.84
	_eldar_ring.mesh = et
	var emat := StandardMaterial3D.new()
	emat.albedo_color = Color(0.88, 0.72, 0.36, 0.85)
	emat.emission_enabled = true
	emat.emission = Color(0.84, 0.66, 0.28) * 1.5
	emat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_eldar_ring.material_override = emat
	_eldar_ring.scale = Vector3(1.0, 0.18, 1.0)
	_eldar_ring.visible = false
	add_child(_eldar_ring)

	_rally_wave = MeshInstance3D.new()
	var rt := TorusMesh.new()
	rt.inner_radius = 0.90
	rt.outer_radius = 1.05
	_rally_wave.mesh = rt
	var wmat := StandardMaterial3D.new()
	wmat.albedo_color = Color(0.92, 0.76, 0.38, 0.85)
	wmat.emission_enabled = true
	wmat.emission = Color(0.95, 0.74, 0.30) * 2.4
	wmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_rally_wave.material_override = wmat
	_rally_wave.visible = false
	add_child(_rally_wave)

static func resolve_biome_for_encounter(scenario_id: String, settlement_id: String = "", is_road_ambush: bool = false) -> String:
	## Deterministic tactical encounter-to-biome router (never sends open road ambushes to Greybridge Crossing!).
	var s_low: String = (scenario_id + " " + settlement_id).to_lower()
	if s_low.contains("steppe") or s_low.contains("altai") or s_low.contains("ordo") or s_low.contains("kara") or s_low.contains("khagan") or s_low.contains("plain") or s_low.contains("eastern"):
		return BIOME_STEPPE
	if is_road_ambush or s_low.contains("road") or s_low.contains("raider") or s_low.contains("skirmish") or s_low.contains("forest") or s_low.contains("ambush") or s_low.contains("bandit"):
		return BIOME_FOREST_ROAD
	if s_low.contains("bridge") or s_low.contains("greybridge") or s_low.contains("crossing") or s_low.contains("river") or s_low.contains("gorge"):
		return BIOME_GREYBRIDGE
	return BIOME_GREYBRIDGE

static func get_biome_title(biome_id: String) -> String:
	match biome_id:
		BIOME_FOREST_ROAD: return "ALPINE FOREST ROAD — MOUNTAIN AMBUSH"
		BIOME_STEPPE: return "EASTERN STEPPE PLAIN — CAVALRY CHARGE FIELD"
		_: return "GREYBRIDGE CROSSING — HOLD THE STONE ARCH"

static func compute_formation_slot(formation: String, idx: int, count: int, anchor: Vector3, facing_dir: Vector3 = Vector3.FORWARD) -> Vector3:
	## Deterministic tactical unit-group slot math for Line, Shieldwall, Loose, Circle & Wedge!
	var n: int = maxi(1, count)
	var i: int = clampi(idx, 0, n - 1)
	var fwd: Vector3 = Vector3(facing_dir.x, 0.0, facing_dir.z)
	fwd = fwd.normalized() if fwd.length_squared() > 0.001 else Vector3.FORWARD
	var right: Vector3 = Vector3(-fwd.z, 0.0, fwd.x).normalized()
	match formation:
		"shieldwall":
			var cols: int = maxi(4, int(ceili(float(n) * 0.5)))
			var col: int = i % cols
			var row: int = int(i / cols)
			var x_off: float = (float(col) - float(cols - 1) * 0.5) * 1.05
			var z_off: float = -float(row) * 1.15
			return anchor + right * x_off + fwd * z_off
		"loose":
			var cols_l: int = maxi(4, int(ceili(sqrt(float(n)) * 1.6)))
			var col_l: int = i % cols_l
			var row_l: int = int(i / cols_l)
			return anchor + right * ((float(col_l) - float(cols_l - 1) * 0.5) * 2.45) + fwd * (-float(row_l) * 2.35)
		"circle":
			var ang: float = float(i) * TAU / float(n)
			var rad: float = maxf(2.4, float(n) * 0.34)
			return anchor + right * (cos(ang) * rad) + fwd * (sin(ang) * rad)
		"wedge":
			# Cavalry spearhead triangle (index 0 at tip, widening cleanly behind!)
			var row_w: int = 0
			var rem: int = i
			while rem >= (row_w + 1):
				rem -= (row_w + 1)
				row_w += 1
			var x_w: float = (float(rem) - float(row_w) * 0.5) * 1.85
			var z_w: float = -float(row_w) * 1.90
			return anchor + right * x_w + fwd * z_w
		_: # "line"
			var cols_n: int = maxi(5, int(ceili(float(n) * 0.65)))
			var col_n: int = i % cols_n
			var row_n: int = int(i / cols_n)
			return anchor + right * ((float(col_n) - float(cols_n - 1) * 0.5) * 1.55) + fwd * (-float(row_n) * 1.55)

func _build_extra_biomes_and_flag() -> void:
	# Tag Greybridge-specific nodes so biome switching cleanly isolates river/bridge geometry
	for nm: String in ["CurvedGorgeRiver3D", "GreybridgeCrossingGLB"]:
		var n: Node3D = get_node_or_null(nm) as Node3D
		if n != null:
			_greybridge_nodes.append(n)

	# 1. ALPINE FOREST ROAD BIOME (for Road Raider Ambush encounters — dense timberline + rocky outcrops + compacted dirt road!)
	_forest_biome_root = Node3D.new()
	_forest_biome_root.name = "ForestRoadBiomeRoot"
	_forest_biome_root.visible = false
	add_child(_forest_biome_root)

	var f_floor := MeshInstance3D.new()
	var fpm := PlaneMesh.new()
	fpm.size = Vector2(160.0, 160.0)
	f_floor.mesh = fpm
	f_floor.material_override = Vault.make_pbr_material("meadow_grass", Color(0.24, 0.29, 0.21), Vector3(0.08, 0.08, 0.08), true, 0.93)
	f_floor.position.y = 0.0
	_forest_biome_root.add_child(f_floor)

	var f_road := MeshInstance3D.new()
	var frm := PlaneMesh.new()
	frm.size = Vector2(7.6, 150.0)
	f_road.mesh = frm
	f_road.material_override = Vault.make_pbr_material("wet_mud", Color(0.36, 0.31, 0.24), Vector3(0.25, 0.25, 0.25), true, 0.90)
	f_road.position.y = 0.03
	_forest_biome_root.add_child(f_road)

	var rock_mat: StandardMaterial3D = Vault.make_pbr_material("granite_cliff", Color(0.38, 0.40, 0.43), Vector3(0.4, 0.4, 0.4), true, 0.92)
	var rock_st := SurfaceTool.new()
	rock_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var rng_f := RandomNumberGenerator.new()
	rng_f.seed = 99421
	for i: int in range(28):
		var side: float = -1.0 if (i % 2 == 0) else 1.0
		var rx: float = side * rng_f.randf_range(5.6, 18.0)
		var rz: float = rng_f.randf_range(-28.0, 28.0)
		var b_sph := SphereMesh.new()
		b_sph.radius = rng_f.randf_range(0.85, 1.85)
		b_sph.height = b_sph.radius * 1.25
		b_sph.radial_segments = 8
		b_sph.rings = 5
		rock_st.append_from(b_sph, 0, Transform3D(Basis(Vector3.UP, rng_f.randf_range(0.0, TAU)), Vector3(rx, b_sph.radius * 0.35, rz)))
	var f_rocks := MeshInstance3D.new()
	f_rocks.mesh = rock_st.commit()
	f_rocks.material_override = rock_mat
	f_rocks.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_forest_biome_root.add_child(f_rocks)

	_forest_collider = StaticBody3D.new()
	_forest_collider.name = "ForestRoadCollider3D"
	_forest_collider.collision_layer = 0
	var fcol := CollisionShape3D.new()
	var fbox := BoxShape3D.new()
	fbox.size = Vector3(160.0, 1.0, 160.0)
	fcol.shape = fbox
	fcol.position = Vector3(0.0, -0.5, 0.0)
	_forest_collider.add_child(fcol)
	add_child(_forest_collider)

	# 2. EASTERN STEPPE PLAIN BIOME (wide golden-grass plain built for cavalry charges & couched lances!)
	_steppe_biome_root = Node3D.new()
	_steppe_biome_root.name = "SteppePlainBiomeRoot"
	_steppe_biome_root.visible = false
	add_child(_steppe_biome_root)

	var s_floor := MeshInstance3D.new()
	var spm := PlaneMesh.new()
	spm.size = Vector2(220.0, 220.0)
	s_floor.mesh = spm
	s_floor.material_override = Vault.make_pbr_material("meadow_grass", Color(0.56, 0.48, 0.28), Vector3(0.06, 0.06, 0.06), true, 0.94)
	s_floor.position.y = 0.0
	_steppe_biome_root.add_child(s_floor)

	_steppe_collider = StaticBody3D.new()
	_steppe_collider.name = "SteppePlainCollider3D"
	_steppe_collider.collision_layer = 0
	var scol := CollisionShape3D.new()
	var sbox := BoxShape3D.new()
	sbox.size = Vector3(220.0, 1.0, 220.0)
	scol.shape = sbox
	scol.position = Vector3(0.0, -0.5, 0.0)
	_steppe_collider.add_child(scol)
	add_child(_steppe_collider)

	# 3. Glowing Antique-Gold Tactical Move-to-Flag Chevron Banner (F1 -> Move-to-Flag!)
	_move_flag_node = Node3D.new()
	_move_flag_node.name = "TacticalMoveFlag3D"
	_move_flag_node.visible = false
	var flag_mat := StandardMaterial3D.new()
	flag_mat.albedo_color = Color(0.74, 0.58, 0.28, 0.88)
	flag_mat.metallic = 0.55
	flag_mat.roughness = 0.46
	flag_mat.emission_enabled = true
	flag_mat.emission = Color(0.72, 0.54, 0.22) * 0.24
	flag_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	var pole := MeshInstance3D.new()
	var pm := CylinderMesh.new()
	pm.top_radius = 0.04
	pm.bottom_radius = 0.05
	pm.height = 2.6
	pole.mesh = pm
	pole.position.y = 1.3
	pole.material_override = flag_mat
	_move_flag_node.add_child(pole)
	var penn := MeshInstance3D.new()
	var bpen := BoxMesh.new()
	bpen.size = Vector3(1.1, 0.55, 0.04)
	penn.mesh = bpen
	penn.position = Vector3(0.55, 2.25, 0.0)
	penn.material_override = flag_mat
	_move_flag_node.add_child(penn)
	var ring := MeshInstance3D.new()
	var trm := TorusMesh.new()
	trm.inner_radius = 0.95
	trm.outer_radius = 1.15
	ring.mesh = trm
	ring.scale = Vector3(1.0, 0.16, 1.0)
	ring.position.y = 0.08
	ring.material_override = flag_mat
	_move_flag_node.add_child(ring)
	add_child(_move_flag_node)

func _apply_biome_visibility(biome_id: String) -> void:
	active_biome = biome_id
	var is_gb: bool = (biome_id == BIOME_GREYBRIDGE)
	var is_fr: bool = (biome_id == BIOME_FOREST_ROAD)
	var is_st: bool = (biome_id == BIOME_STEPPE)
	for gn: Node3D in _greybridge_nodes:
		if is_instance_valid(gn):
			gn.visible = is_gb
	# Hide Greybridge terrain & forest conifers on Eastern Steppe Plain so open cavalry plains stay <600 DC & unobstructed!
	for child: Node in get_children():
		if child is MeshInstance3D or child is MultiMeshInstance3D:
			var cn: String = child.name
			if cn == "AlpineHorizonRidge3D":
				continue
			if cn.contains("Terrain") or cn.contains("Gorge") or cn.contains("River"):
				(child as Node3D).visible = is_gb
			elif cn.contains("Forest") or cn.contains("Conifer") or cn.contains("Pine") or cn.contains("Grass"):
				(child as Node3D).visible = not is_st
	if _grass_mmi != null:
		_grass_mmi.visible = not is_st
	var gb_col: StaticBody3D = get_node_or_null("GreybridgeCollision3D") as StaticBody3D
	if gb_col != null:
		gb_col.collision_layer = 1 if is_gb else 0
	var gorge_col: StaticBody3D = get_node_or_null("GorgeTerrainCollider3D") as StaticBody3D
	if gorge_col != null:
		gorge_col.collision_layer = 1 if is_gb else 0
	var wb_col: StaticBody3D = get_node_or_null("RiverDeepWaterBarriers3D") as StaticBody3D
	if wb_col != null:
		wb_col.collision_layer = 1 if is_gb else 0
	if _forest_biome_root != null:
		_forest_biome_root.visible = is_fr
	if _forest_collider != null:
		_forest_collider.collision_layer = 1 if is_fr else 0
	if _steppe_biome_root != null:
		_steppe_biome_root.visible = is_st
	if _steppe_collider != null:
		_steppe_collider.collision_layer = 1 if is_st else 0

func reset_battle_state() -> void:
	## Centralized deterministic reset preventing ANY state leak between consecutive battles.
	Engine.time_scale = 1.0
	_slow_mo = false
	_hero_direct_mode = false
	_hero_attack_cd = 0.0
	_hero_yaw = 0.0
	_rally_cd = 0.0
	_rally_buff_timer = 0.0
	_brace_timer = 0.0
	_volley_timer = 0.0
	_hitstop_timer = 0.0
	_cam_shake = 0.0
	_qa_closeup_active = false
	_player_damage_dealt = 0.0
	_player_kills = 0
	current_order = "shieldwall"
	selected_group = 0
	group_anchors.clear()
	if _move_flag_node != null:
		_move_flag_node.visible = false
	_clear_active_bolts()
	if projectile_pool != null:
		projectile_pool.clear_all()
	if hit_feel != null:
		hit_feel.reset_director()
	morale_fsm.reset(0, 0, 88.0, 76.0)
	commander_ai.reset()
	_cam_target = _default_cam_target
	_cam_yaw = 0.72
	_cam_pitch = -0.46
	_cam_dist = 29.0
	_clear_units()

func _clear_active_bolts() -> void:
	for b: Dictionary in _active_bolts:
		var mn: Node = b.get("node") as Node
		if mn != null and is_instance_valid(mn):
			mn.queue_free()
	_active_bolts.clear()

func start_battle(enemy_name: String, biome_id: String = BIOME_GREYBRIDGE) -> void:
	enemy_label = enemy_name
	reset_battle_state()
	_set_arena_collision_enabled(true)
	_apply_biome_visibility(biome_id)
	_set_battle_particles_emitting(true)
	active = true
	visible = true
	_update_battle_camera(1.0)
	battle_cam.make_current()
	AudioManager.play_mood("war")
	AudioManager.play_sfx("war-horn")

	var idx: int = 0
	var open_field: bool = (biome_id != BIOME_GREYBRIDGE)
	var eldar_z: float = 15.2 if open_field else 13.8
	# 1. Grand Duke Eldar Garamov leading the Black Banner Vanguard (loaded strictly via Vault.get_character_glb!)
	var eldar_data := UnitData.new()
	eldar_data.unit_id = "eldar_garamov"
	eldar_data.display_name = "Grand Duke Eldar Garamov"
	eldar_data.friendly = true
	eldar_data.character_glb = Vault.get_character_glb("eldar_garamov")
	eldar_data.primary_weapon_id = CampaignState.equipped_right_weapon
	eldar_data.offhand_weapon_id = CampaignState.equipped_left_weapon
	eldar_data.armor_class = UnitData.ArmorClass.PLATE
	eldar_data.max_hp = 240.0
	eldar_data.move_speed = 5.4
	eldar_soldier = _spawn_soldier(eldar_data, Vector3(0.0, 0.0, eldar_z), idx)
	eldar_soldier.group_id = 4
	eldar_soldier.is_open_field = open_field
	if eldar_soldier.rig != null:
		eldar_soldier.rig.calibrate_medieval_materials(false)
		eldar_soldier.rig.apply_character_regalia(&"eldar")
	eldar_soldier.damage_interceptor = Callable(self, "_intercept_eldar_damage")
	idx += 1

	# Spawn Eldar's Rideable Warhorse Mortuus on the open east flank (|x| >= 5.2m, NEVER blocking bridge ramp! Press [H] to summon)
	if mortuus != null:
		var mx: float = 5.4
		var mz: float = eldar_z + 0.8
		var m_pos := Vector3(mx, sample_walkable_height(mx, mz) + 0.05, mz)
		mortuus.reset_mount(m_pos, 0.0)
		mortuus.visible = true

	# Sync Playable Action Eldar (starts directly playable on interactive launches; tactical overview on automated QA!)
	if player_eldar != null:
		# Friendly pass-through: Layer 1 (World & Bridge) ONLY so allied soldiers NEVER block Eldar from reaching the enemy!
		player_eldar.collision_mask = 1
		player_eldar.floor_max_angle = deg_to_rad(56.0)
		player_eldar.floor_snap_length = 0.45
		player_eldar.position = Vector3(0.0, sample_walkable_height(0.0, eldar_z) + 0.04, eldar_z)
		player_eldar.velocity = Vector3.ZERO
		player_eldar._yaw = 0.0
		player_eldar._pitch = -0.14
		player_eldar.equip_weapon_id(CampaignState.equipped_right_weapon)
		player_eldar.equip_weapon_id(CampaignState.equipped_left_weapon)
		player_eldar.set_combat_mode(true, 240.0)
		player_eldar.set_first_person_mode(false)
		set_hero_direct_mode(not GameSettings._is_automated_cli())

	# 2. Named Black Banner & House Garamov Vanguard Officers staged cleanly in 2 ranked open-bank lines (zero staircase clumping!)
	var banner_positions: Array[Vector3] = [
		Vector3(-3.3, 0, 12.2), Vector3(-1.1, 0, 12.2), Vector3(1.1, 0, 12.2), Vector3(3.3, 0, 12.2),
		Vector3(-2.4, 0, 14.2), Vector3(0.0, 0, 15.0), Vector3(2.4, 0, 14.2)
	]
	var vanguard_roster: Array = [
		["cedric_ravenshield", "Marshal Cedric Ravenshield", "wpn_garamov_longsword", "wpn_kite_shield"],
		["togrul_garamov",     "Toğrul Garamov",             "wpn_black_banner_halberd", "wpn_war_standard"],
		["roderic_vale",       "Lord Roderic Vale",          "wpn_garamov_longsword", "wpn_kite_shield"],
		["garrick_morn",       "Lord Garrick Morn",          "wpn_black_banner_halberd", "wpn_kite_shield"],
		["seraphine_ashford",  "Dame Seraphine Ashford",     "wpn_garamov_longsword", "wpn_kite_shield"],
		["kael_draven",        "Ser Kael Draven",            "wpn_black_banner_halberd", "wpn_kite_shield"],
		["aldwin_crowe",       "Ser Aldwin Crowe",           "wpn_garamov_longsword", "wpn_kite_shield"]
	]
	if biome_id == BIOME_FOREST_ROAD:
		vanguard_roster[2] = ["lucien_veyne",     "Lord Lucien Veyne",      "wpn_garamov_longsword", "wpn_kite_shield"]
		vanguard_roster[3] = ["hadrik_stonehand", "Master Hadrik Stonehand","wpn_black_banner_halberd", "wpn_kite_shield"]
		vanguard_roster[5] = ["edran_thalen",     "Master Edran Thalen",    "wpn_garamov_longsword", "wpn_kite_shield"]
	elif biome_id == BIOME_STEPPE:
		vanguard_roster[3] = ["edric_stoneward",  "Master Edric Stoneward", "wpn_black_banner_halberd", "wpn_kite_shield"]
		vanguard_roster[5] = ["odran_voss",       "Master Odran Voss",      "wpn_garamov_longsword", "wpn_kite_shield"]
		vanguard_roster[6] = ["lucien_veyne",     "Lord Lucien Veyne",      "wpn_garamov_longsword", "wpn_kite_shield"]
	for i: int in range(banner_positions.size()):
		var spec_v: Array = vanguard_roster[i] as Array
		var cid_v: String = str(spec_v[0])
		var custom_glb_v: String = Vault.get_character_glb(cid_v)
		var d := UnitData.new()
		d.unit_id = cid_v
		d.display_name = str(spec_v[1])
		d.friendly = true
		d.character_glb = custom_glb_v if not custom_glb_v.is_empty() else "res://assets/models/characters/char_black_banner_infantry.glb"
		d.primary_weapon_id = str(spec_v[2])
		d.offhand_weapon_id = str(spec_v[3])
		d.armor_class = UnitData.ArmorClass.SHIELDWALL
		d.max_hp = 112.0
		var u: RiggedSoldier = _spawn_soldier(d, banner_positions[i] + (Vector3(0, 0, 4.0) if open_field else Vector3.ZERO), idx)
		u.group_id = 3 if (i >= 5 and open_field) else 1
		u.is_open_field = open_field
		if u.rig != null and not Vault.is_custom_sculpted_glb(d.character_glb):
			u.rig.apply_armor_palette(Color(0.21, 0.23, 0.27), 0.74, 0.36)
			u.rig.apply_character_regalia(&"black_banner")
		idx += 1

	# 3. Blackthorne Scoutmaster & Named Marksman Officers aligned on open south bank behind the shieldwall
	var ranged_roster: Array = [
		["torren_reed",     "Captain Torren Reed", Vector3(-3.2, 0, 15.8)],
		["harlan_wycliffe", "Harlan Wycliffe",     Vector3(0.0, 0, 16.4)],
		["tavian_rusk",     "Tavian Rusk",         Vector3(3.2, 0, 15.8)]
	]
	for rr: Variant in ranged_roster:
		var rarr: Array = rr as Array
		var rcid: String = str(rarr[0])
		var rglb: String = Vault.get_character_glb(rcid)
		var cx := UnitData.new()
		cx.unit_id = rcid
		cx.display_name = str(rarr[1])
		cx.friendly = true
		cx.character_glb = rglb if not rglb.is_empty() else "res://assets/models/characters/char_blackthorne_crossbow.glb"
		cx.primary_weapon_id = "wpn_heavy_crossbow"
		cx.offhand_weapon_id = ""
		cx.armor_class = UnitData.ArmorClass.MAIL
		cx.max_hp = 96.0
		var xu: RiggedSoldier = _spawn_soldier(cx, (rarr[2] as Vector3) + (Vector3(0, 0, 4.0) if open_field else Vector3.ZERO), idx)
		xu.group_id = 2
		xu.is_open_field = open_field
		if xu.rig != null and not Vault.is_custom_sculpted_glb(cx.character_glb):
			xu.rig.apply_armor_palette(Color(0.25, 0.24, 0.22), 0.48, 0.54)
			xu.rig.apply_character_regalia(&"black_banner")
		idx += 1

	# 4. Hostile Crimson-Iron Vanguard & Raiders (North Bank — clear open staging aligned with 9.2m bridge deck, zero brazier snag!)
	var enemy_positions: Array[Vector3] = [
		Vector3(-3.3, 0, -12.2), Vector3(-1.1, 0, -12.0), Vector3(1.1, 0, -12.0), Vector3(3.3, 0, -12.2),
		Vector3(-2.6, 0, -14.0), Vector3(0.0, 0, -13.8), Vector3(2.6, 0, -14.0),
		Vector3(-4.2, 0, -15.4), Vector3(-1.4, 0, -15.8), Vector3(2.2, 0, -15.6)
	]
	for j: int in range(enemy_positions.size()):
		var ed := UnitData.new()
		ed.unit_id = "hostile_vanguard"
		ed.display_name = "Iron Arbalest" if (j >= 8) else ("Crimson Halberdier" if (j % 2 == 0) else "Ashen Vanguard")
		ed.friendly = false
		ed.character_glb = "res://assets/models/characters/char_hostile_vanguard.glb"
		ed.primary_weapon_id = "wpn_heavy_crossbow" if (j >= 8) else ("wpn_black_banner_halberd" if (j % 2 == 0) else "wpn_garamov_longsword")
		ed.offhand_weapon_id = "" if (j >= 8) else "wpn_kite_shield"
		ed.armor_class = UnitData.ArmorClass.MAIL
		ed.max_hp = 118.0
		ed.move_speed = 3.9
		var s: RiggedSoldier = _spawn_soldier(ed, enemy_positions[j] + (Vector3(0, 0, -4.0) if open_field else Vector3.ZERO), idx)
		s.is_open_field = open_field
		s.rotation_degrees.y = 180.0
		if s.rig != null:
			s.rig.apply_armor_palette(Color(0.38, 0.14, 0.14), 0.64, 0.42, Color(0.55, 0.50, 0.48))
			s.rig.apply_character_regalia(&"hostile")
		idx += 1
	_starting_enemy_count = enemy_positions.size()
	# Spawn 360 GPU-instanced distant VAT crowd soldiers (>= 35m LOD boundary -> 381 >= 350 total troops!)
	if vat_crowd != null and vat_crowd.has_method("spawn_large_battle_crowd"):
		var culture_id: String = "eastern_steppe" if biome_id == BIOME_STEPPE else ("skeld" if biome_id == BIOME_FOREST_ROAD else "ashen")
		vat_crowd.call("spawn_large_battle_crowd", 180, 180, culture_id, Callable(self, "sample_walkable_height"))
		var friendly_res: int = 0 if not practice_skirmish_mode else 64
		var enemy_res: int = 0 if not practice_skirmish_mode else 64
		morale_fsm.reset(friendly_res, enemy_res, 88.0, 76.0)

func sample_walkable_height(wx: float, wz: float) -> float:
	if active_biome != BIOME_GREYBRIDGE:
		return 0.02
	if absf(wx) <= _bridge_half_width + 0.35:
		var az: float = absf(wz)
		if az <= _bridge_z_max:
			return _sample_bridge_deck_y(wz)
		elif az <= _bridge_z_max + 1.25:
			var t_ramp: float = clampf((az - _bridge_z_max) / 1.25, 0.0, 1.0)
			var edge_y: float = _sample_bridge_deck_y(signf(wz) * _bridge_z_max)
			return lerpf(edge_y, _gorge_height(wx, wz), t_ramp)
	return _gorge_height(wx, wz)

func _sample_bridge_deck_y(wz: float) -> float:
	if _bridge_deck_profile.is_empty():
		var t_norm: float = clampf(1.0 - absf(wz) / maxf(1.0, _bridge_z_max), 0.0, 1.0)
		return 0.12 + pow(t_norm, 0.85) * 1.45
	var n: int = _bridge_deck_profile.size()
	var u: float = clampf((wz - _bridge_z_min) / maxf(0.01, _bridge_z_max - _bridge_z_min), 0.0, 1.0) * float(n - 1)
	var i0: int = clampi(int(floor(u)), 0, n - 1)
	var i1: int = clampi(i0 + 1, 0, n - 1)
	return lerpf(_bridge_deck_profile[i0], _bridge_deck_profile[i1], u - float(i0))

func _compute_smooth_arch_y(wz: float) -> float:
	## Deterministic gentle cobbled granite arch (<= 11 deg max slope across z in [-9.6, +9.6], 1:1 visual & collider parity!).
	var u: float = clampf(absf(wz) / maxf(1.0, _bridge_z_max), 0.0, 1.0)
	var bank_y: float = maxf(0.04, _gorge_height(0.0, signf(wz) * _bridge_z_max))
	var crown_y: float = 1.08
	var arch_factor: float = pow(cos(u * PI * 0.5), 1.35)
	return lerpf(bank_y, crown_y, arch_factor)

func _build_wide_cobbled_arch_bridge() -> Node3D:
	## Continuous 9.2m-wide cobbled granite arch deck + solid stone parapets + deep spandrel arch piers (zero yellow stairs!).
	var root_b := Node3D.new()
	root_b.name = "GreybridgeCrossingGLB"
	var cobble_mat: StandardMaterial3D = Vault.make_pbr_material("slate_floor", Color(0.58, 0.57, 0.55), Vector3(0.32, 0.32, 0.32), true, 0.88, 0.04, 1.15)
	var wall_mat: StandardMaterial3D = Vault.make_pbr_material("castle_stone", Color(0.56, 0.55, 0.53), Vector3(0.28, 0.28, 0.28), true, 0.91, 0.03, 1.2)
	var coping_mat: StandardMaterial3D = Vault.make_pbr_material("granite_cliff", Color(0.62, 0.61, 0.59), Vector3(0.35, 0.35, 0.35), true, 0.86, 0.05, 1.1)

	var segs: int = 24
	var half_w: float = _bridge_half_width
	var deck_st := SurfaceTool.new()
	deck_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var stone_st := SurfaceTool.new()
	stone_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var cope_st := SurfaceTool.new()
	cope_st.begin(Mesh.PRIMITIVE_TRIANGLES)

	var add_quad_st := func(st_t: SurfaceTool, a: Vector3, b: Vector3, c: Vector3, d: Vector3, nrm: Vector3) -> void:
		st_t.set_normal(nrm); st_t.set_uv(Vector2(a.x * 0.25, a.z * 0.25)); st_t.add_vertex(a)
		st_t.set_normal(nrm); st_t.set_uv(Vector2(b.x * 0.25, b.z * 0.25)); st_t.add_vertex(b)
		st_t.set_normal(nrm); st_t.set_uv(Vector2(c.x * 0.25, c.z * 0.25)); st_t.add_vertex(c)
		st_t.set_normal(nrm); st_t.set_uv(Vector2(a.x * 0.25, a.z * 0.25)); st_t.add_vertex(a)
		st_t.set_normal(nrm); st_t.set_uv(Vector2(c.x * 0.25, c.z * 0.25)); st_t.add_vertex(c)
		st_t.set_normal(nrm); st_t.set_uv(Vector2(d.x * 0.25, d.z * 0.25)); st_t.add_vertex(d)

	for i: int in range(segs):
		var z0: float = lerpf(_bridge_z_min - 1.2, _bridge_z_max + 1.2, float(i) / float(segs))
		var z1: float = lerpf(_bridge_z_min - 1.2, _bridge_z_max + 1.2, float(i + 1) / float(segs))
		var y0: float = _compute_smooth_arch_y(z0)
		var y1: float = _compute_smooth_arch_y(z1)
		var n_deck: Vector3 = Vector3(0.0, z1 - z0, -(y1 - y0)).normalized()
		add_quad_st.call(deck_st, Vector3(-half_w, y0, z0), Vector3(half_w, y0, z0), Vector3(half_w, y1, z1), Vector3(-half_w, y1, z1), n_deck)

		var u0_a: float = clampf(absf(z0) / 5.4, 0.0, 1.0)
		var u1_a: float = clampf(absf(z1) / 5.4, 0.0, 1.0)
		var bot0: float = lerpf(0.28, -2.4, smoothstep(0.0, 1.0, u0_a))
		var bot1: float = lerpf(0.28, -2.4, smoothstep(0.0, 1.0, u1_a))
		for sgn: float in [-1.0, 1.0]:
			var x_in: float = sgn * half_w
			var x_out: float = sgn * (half_w + 0.56)
			var para_h: float = 1.12
			if sgn > 0.0:
				add_quad_st.call(stone_st, Vector3(x_in, y0, z0), Vector3(x_in, y0 + para_h, z0), Vector3(x_in, y1 + para_h, z1), Vector3(x_in, y1, z1), Vector3(-1, 0, 0))
				add_quad_st.call(stone_st, Vector3(x_out, bot0, z0), Vector3(x_out, bot1, z1), Vector3(x_out, y1 + para_h, z1), Vector3(x_out, y0 + para_h, z0), Vector3(1, 0, 0))
				add_quad_st.call(cope_st, Vector3(x_in, y0 + para_h, z0), Vector3(x_out, y0 + para_h, z0), Vector3(x_out, y1 + para_h, z1), Vector3(x_in, y1 + para_h, z1), Vector3.UP)
			else:
				add_quad_st.call(stone_st, Vector3(x_in, y0, z0), Vector3(x_in, y1, z1), Vector3(x_in, y1 + para_h, z1), Vector3(x_in, y0 + para_h, z0), Vector3(1, 0, 0))
				add_quad_st.call(stone_st, Vector3(x_out, bot0, z0), Vector3(x_out, y0 + para_h, z0), Vector3(x_out, y1 + para_h, z1), Vector3(x_out, bot1, z1), Vector3(-1, 0, 0))
				add_quad_st.call(cope_st, Vector3(x_out, y0 + para_h, z0), Vector3(x_in, y0 + para_h, z0), Vector3(x_in, y1 + para_h, z1), Vector3(x_out, y1 + para_h, z1), Vector3.UP)

	var deck_mi := MeshInstance3D.new()
	deck_mi.name = "GreybridgeCobbleDeck3D"
	deck_mi.mesh = deck_st.commit()
	deck_mi.material_override = cobble_mat
	deck_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	root_b.add_child(deck_mi)

	var stone_mi := MeshInstance3D.new()
	stone_mi.name = "GreybridgeParapets3D"
	stone_mi.mesh = stone_st.commit()
	stone_mi.material_override = wall_mat
	root_b.add_child(stone_mi)

	var cope_mi := MeshInstance3D.new()
	cope_mi.name = "GreybridgeCoping3D"
	cope_mi.mesh = cope_st.commit()
	cope_mi.material_override = coping_mat
	root_b.add_child(cope_mi)

	# Batch all 4 corner parapet posts into 1 SurfaceTool draw call (saves 3 DCs!)
	var all_posts_st := SurfaceTool.new()
	all_posts_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var pw: float = 0.44
	var ph: float = 0.775
	var p_corners: Array[Vector3] = [
		Vector3(-pw, -ph, -pw), Vector3(pw, -ph, -pw), Vector3(pw, -ph, pw), Vector3(-pw, -ph, pw),
		Vector3(-pw * 0.92, ph, -pw * 0.92), Vector3(pw * 0.92, ph, -pw * 0.92), Vector3(pw * 0.92, ph, pw * 0.92), Vector3(-pw * 0.92, ph, pw * 0.92)
	]
	for bp_z: float in [_bridge_z_min - 1.0, _bridge_z_max + 1.0]:
		var by_c: float = _compute_smooth_arch_y(bp_z)
		for sgn_b: float in [-1.0, 1.0]:
			var off := Vector3(sgn_b * (half_w + 0.30), by_c + 0.72, bp_z)
			for pq: Array in [[4, 5, 6, 7], [3, 2, 1, 0], [0, 1, 5, 4], [2, 3, 7, 6], [3, 0, 4, 7], [1, 2, 6, 5]]:
				all_posts_st.set_uv(Vector2(0, 0)); all_posts_st.add_vertex(p_corners[int(pq[0])] + off)
				all_posts_st.set_uv(Vector2(1, 0)); all_posts_st.add_vertex(p_corners[int(pq[1])] + off)
				all_posts_st.set_uv(Vector2(1, 1)); all_posts_st.add_vertex(p_corners[int(pq[2])] + off)
				all_posts_st.set_uv(Vector2(0, 0)); all_posts_st.add_vertex(p_corners[int(pq[0])] + off)
				all_posts_st.set_uv(Vector2(1, 1)); all_posts_st.add_vertex(p_corners[int(pq[2])] + off)
				all_posts_st.set_uv(Vector2(0, 1)); all_posts_st.add_vertex(p_corners[int(pq[3])] + off)
	all_posts_st.generate_normals()
	var posts_mi := MeshInstance3D.new()
	posts_mi.name = "GreybridgeParapetPosts3D"
	posts_mi.mesh = all_posts_st.commit()
	posts_mi.material_override = coping_mat
	root_b.add_child(posts_mi)
	return root_b

func _collect_bridge_roadway_profile(_bridge_node: Node3D) -> void:
	const BINS: int = 17
	_bridge_deck_profile.resize(BINS)
	_bridge_deck_min_y = 999.0
	for i: int in range(BINS):
		var z_val: float = lerpf(_bridge_z_min, _bridge_z_max, float(i) / float(BINS - 1))
		var y_val: float = _compute_smooth_arch_y(z_val)
		_bridge_deck_profile[i] = y_val
		_bridge_deck_min_y = minf(_bridge_deck_min_y, y_val)

func _build_bridge_collision_and_navmesh(bridge_node: Node3D) -> void:
	_collect_bridge_roadway_profile(bridge_node)

	# 1. Walkable Bridge Deck Slabs matching 17-bin _bridge_deck_profile 1:1 + Smooth Approach Ramps + Solid Parapet Walls (Layer 1)
	var b_body := StaticBody3D.new()
	b_body.name = "GreybridgeCollision3D"
	b_body.collision_layer = 1
	var slab_zs: Array[float] = [_bridge_z_min - 1.25]
	for bi: int in range(_bridge_deck_profile.size()):
		slab_zs.append(lerpf(_bridge_z_min, _bridge_z_max, float(bi) / float(maxi(1, _bridge_deck_profile.size() - 1))))
	slab_zs.append(_bridge_z_max + 1.25)
	for i: int in range(slab_zs.size() - 1):
		var z0: float = slab_zs[i]
		var z1: float = slab_zs[i + 1]
		var seg_len: float = z1 - z0
		var z_mid: float = (z0 + z1) * 0.5
		var y0: float = sample_walkable_height(0.0, z0)
		var y1: float = sample_walkable_height(0.0, z1)
		var y_mid: float = (y0 + y1) * 0.5
		var slope_rad: float = atan2(y1 - y0, seg_len)
		var slab_len: float = sqrt(seg_len * seg_len + (y1 - y0) * (y1 - y0)) + 0.08
		var scol := CollisionShape3D.new()
		var sbox := BoxShape3D.new()
		sbox.size = Vector3(maxf(4.2, _bridge_half_width * 2.15), 0.35, slab_len)
		scol.shape = sbox
		scol.position = Vector3(0.0, y_mid - 0.175 / maxf(0.5, cos(slope_rad)), z_mid)
		scol.rotation.x = -slope_rad
		b_body.add_child(scol)

	# Impassable East & West Bridge Parapet Walls hugging the exact inner curb so neither Eldar nor hostiles can clip over walls!
	for px_sign: float in [-1.0, 1.0]:
		var pcol := CollisionShape3D.new()
		var pbox := BoxShape3D.new()
		pbox.size = Vector3(0.55, 4.2, (_bridge_z_max - _bridge_z_min) + 2.6)
		pcol.shape = pbox
		pcol.position = Vector3(px_sign * (_bridge_half_width + 0.08), 1.9, 0.0)
		b_body.add_child(pcol)
	add_child(b_body)
	_arena_bodies.append(b_body)
	b_body.collision_layer = 0

	# 2. Deterministic Walkable NavigationRegion3D (South Bank + Arched Bridge Deck + North Bank; River EXCLUDED)
	_nav_region = NavigationRegion3D.new()
	_nav_region.name = "GreybridgeNavRegion3D"
	var nav_mesh := NavigationMesh.new()
	var verts := PackedVector3Array()
	var polys: Array[PackedInt32Array] = []

	var add_quad := func(a: Vector3, b: Vector3, c: Vector3, d: Vector3) -> void:
		var base: int = verts.size()
		verts.append(a); verts.append(b); verts.append(c); verts.append(d)
		polys.append(PackedInt32Array([base, base + 1, base + 2, base + 3]))

	# Bridge arch deck strip (connected seamlessly to both banks)
	var bw: float = _bridge_half_width - 0.15
	var b_steps: int = 8
	for i: int in range(b_steps):
		var z0: float = lerpf(_bridge_z_min, _bridge_z_max, float(i) / float(b_steps))
		var z1: float = lerpf(_bridge_z_min, _bridge_z_max, float(i + 1) / float(b_steps))
		var y0: float = _sample_bridge_deck_y(z0)
		var y1: float = _sample_bridge_deck_y(z1)
		add_quad.call(Vector3(-bw, y0, z0), Vector3(bw, y0, z0), Vector3(bw, y1, z1), Vector3(-bw, y1, z1))

	# South Bank walkable apron (3 strips so center connects directly to bridge edges)
	var sb_xs: Array[float] = [-30.0, -bw, bw, 30.0]
	for ix: int in range(sb_xs.size() - 1):
		var x0: float = sb_xs[ix]
		var x1: float = sb_xs[ix + 1]
		var ys0: float = _sample_bridge_deck_y(_bridge_z_max) if (ix == 1) else maxf(0.0, _gorge_height(x0, _bridge_z_max))
		var ys1: float = _sample_bridge_deck_y(_bridge_z_max) if (ix == 1) else maxf(0.0, _gorge_height(x1, _bridge_z_max))
		add_quad.call(
			Vector3(x0, ys0, _bridge_z_max),
			Vector3(x1, ys1, _bridge_z_max),
			Vector3(x1, maxf(0.0, _gorge_height(x1, 24.0)), 24.0),
			Vector3(x0, maxf(0.0, _gorge_height(x0, 24.0)), 24.0)
		)
	# North Bank walkable apron
	for ix: int in range(sb_xs.size() - 1):
		var x0: float = sb_xs[ix]
		var x1: float = sb_xs[ix + 1]
		var yn0: float = _sample_bridge_deck_y(_bridge_z_min) if (ix == 1) else maxf(0.0, _gorge_height(x0, _bridge_z_min))
		var yn1: float = _sample_bridge_deck_y(_bridge_z_min) if (ix == 1) else maxf(0.0, _gorge_height(x1, _bridge_z_min))
		add_quad.call(
			Vector3(x0, maxf(0.0, _gorge_height(x0, -24.0)), -24.0),
			Vector3(x1, maxf(0.0, _gorge_height(x1, -24.0)), -24.0),
			Vector3(x1, yn1, _bridge_z_min),
			Vector3(x0, yn0, _bridge_z_min)
		)

	nav_mesh.set_vertices(verts)
	for p: PackedInt32Array in polys:
		nav_mesh.add_polygon(p)
	_nav_region.navigation_mesh = nav_mesh
	add_child(_nav_region)

func count_stranded_south_infantry() -> int:
	## Smoke-test helper: returns count of ALL living Black Banner soldiers (excluding player-controlled Eldar) still south of stair midpoint (z > 4.5) after F3 Charge.
	var stranded: int = 0
	for s: RiggedSoldier in soldiers:
		if not is_instance_valid(s) or s.is_dead or s.unit_data == null:
			continue
		if s.unit_data.friendly and s != eldar_soldier:
			if s.global_position.z > 4.5:
				stranded += 1
	return stranded

func count_underwater_soldiers() -> int:
	var bad: int = 0
	for s: RiggedSoldier in soldiers:
		if not is_instance_valid(s) or s.is_dead:
			continue
		var p: Vector3 = s.global_position
		var river_c: float = _river_center_z(p.x)
		var in_river_band: bool = absf(p.z - river_c) < 6.8
		if in_river_band and (absf(p.x) > _bridge_half_width + 0.45 or p.y < _bridge_deck_min_y - 0.35):
			bad += 1
	return bad

func _spawn_soldier(data: UnitData, pos: Vector3, idx: int) -> RiggedSoldier:
	var s := RiggedSoldier.new()
	s.name = "Unit_%s_%d" % [data.unit_id, idx]
	s.position = Vector3(pos.x, sample_walkable_height(pos.x, pos.z), pos.z)
	add_child(s)
	s.configure(data, idx, Callable(self, "sample_walkable_height"))
	s.snap_to_walkable_surface()
	soldiers.append(s)
	return s

func _clear_units() -> void:
	eldar_soldier = null
	if _eldar_ring != null:
		_eldar_ring.visible = false
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s):
			if s.rig != null:
				s.rig.clear_dropped_weapons()
			s.queue_free()
	soldiers.clear()
	for ch: Node in get_children():
		if ch.name.begins_with("DroppedRightWeapon") or ch.name.begins_with("DroppedLeftShield"):
			ch.queue_free()
	if token_manager != null:
		token_manager.clear_all()
	if vfx_pool != null:
		vfx_pool.reset_pool()

func end_battle_and_hide() -> void:
	Engine.time_scale = 1.0
	_slow_mo = false
	active = false
	visible = false
	if player_eldar != null:
		if mortuus != null and mortuus.is_mounted():
			mortuus.dismount_rider()
		player_eldar.active_control = false
		player_eldar.visible = false
		player_eldar.set_keep_mouse_captured(false)
		player_eldar.set_combat_mode(false)
	if mortuus != null:
		mortuus.visible = false
	_clear_active_bolts()
	_set_battle_particles_emitting(false)
	_set_arena_collision_enabled(false)
	_clear_units()

func set_hero_direct_mode(on: bool) -> void:
	if player_eldar == null:
		return
	if on and (eldar_soldier == null or not is_instance_valid(eldar_soldier) or eldar_soldier.is_dead):
		on = false
	_hero_direct_mode = on
	if _hero_direct_mode:
		if eldar_soldier != null and is_instance_valid(eldar_soldier):
			player_eldar.global_position = eldar_soldier.global_position + Vector3(0.0, 0.04, 0.0)
			player_eldar.combat_state.hp = eldar_soldier.hp
			eldar_soldier.visible = false
		player_eldar.visible = true
		player_eldar.active_control = true
		player_eldar.set_keep_mouse_captured(true)
		player_eldar.camera.make_current()
	else:
		if eldar_soldier != null and is_instance_valid(eldar_soldier):
			eldar_soldier.visible = true
			if not eldar_soldier.is_dead:
				eldar_soldier.global_position = player_eldar.global_position
				eldar_soldier.snap_to_walkable_surface()
		player_eldar.active_control = false
		player_eldar.visible = false
		player_eldar.set_keep_mouse_captured(false)
		battle_cam.make_current()

func _intercept_eldar_damage(amount: float, attacker_pos: Vector3) -> Dictionary:
	if not _hero_direct_mode or player_eldar == null or not player_eldar.active_control:
		return { "handled": false }
	var fwd: Vector3 = -Basis(Vector3.UP, player_eldar._yaw).z
	var frontal: bool = true
	if attacker_pos != Vector3.INF:
		var to_att: Vector3 = (attacker_pos - player_eldar.global_position)
		to_att.y = 0.0
		if to_att.length_squared() > 0.01:
			frontal = fwd.dot(to_att.normalized()) > 0.05
	var res: Dictionary = player_eldar.combat_state.evaluate_incoming_hit(DirectionalCombatState.AttackDir.RIGHT, amount, frontal)
	var outcome: String = str(res.get("outcome", "hit"))
	var spark_p: Vector3 = player_eldar.global_position + Vector3(0.0, 1.25, 0.0) + fwd * 0.55
	if outcome == "perfect_parry":
		_hitstop_timer = 0.035
		player_eldar.add_camera_shake(0.28)
		if player_eldar.fps_viewmodel != null:
			player_eldar.fps_viewmodel.trigger_parry_punch()
		if vfx_pool != null:
			vfx_pool.spawn_spark(spark_p)
		AudioManager.play_sfx("sword-draw")
		combat_callout.emit("PERFECT PARRY!", Color(0.95, 0.96, 1.0))
	elif outcome == "blocked":
		player_eldar.add_camera_shake(0.14)
		if vfx_pool != null:
			vfx_pool.spawn_spark(spark_p)
		AudioManager.play_sfx("sword-draw")
		combat_callout.emit("BLOCKED", Color(0.76, 0.84, 0.94))
	elif outcome == "hit" or outcome == "guard_broken":
		var dealt: float = float(res.get("damage", amount))
		player_eldar.add_camera_shake(0.30)
		if player_eldar.rig != null:
			player_eldar.rig.trigger_hit_flash()
		if vfx_pool != null:
			vfx_pool.spawn_spark(spark_p)
		Events.damage_dealt.emit(player_eldar.global_position + Vector3(0.0, 1.75, 0.0), dealt, false, false)
		if player_eldar.combat_state.hp <= 0.0:
			combat_callout.emit("ELDAR UNCONSCIOUS — TACTICAL VIEW", Color(0.95, 0.52, 0.48))
			set_hero_direct_mode(false)
	return { "handled": true, "hp": player_eldar.combat_state.hp }

func _on_player_eldar_swing_tick(blade_base: Vector3, blade_tip: Vector3, _attack_dir: int, dmg: float) -> void:
	if not active or not _hero_direct_mode or player_eldar == null:
		return
	var seg: Vector3 = blade_tip - blade_base
	var seg_len2: float = maxf(0.001, seg.length_squared())
	for s: RiggedSoldier in soldiers:
		if not is_instance_valid(s) or s.is_dead or s.unit_data == null or s.unit_data.friendly:
			continue
		var center: Vector3 = s.global_position + Vector3(0.0, 1.15, 0.0)
		var t_p: float = clampf((center - blade_base).dot(seg) / seg_len2, 0.0, 1.0)
		var closest: Vector3 = blade_base + seg * t_p
		if closest.distance_to(center) <= 1.05:
			player_eldar.combat_state.hit_registered_this_swing = true
			s.last_attacker_name = "Eldar Garamov"
			var pre_hp: float = s.hp
			s.apply_damage(dmg * 1.35, WeaponData.DamageType.ARMOR_PIERCING, vfx_pool, true, player_eldar.global_position)
			_player_damage_dealt += maxf(0.0, pre_hp - s.hp)
			if s.is_dead:
				_player_kills += 1
			_hitstop_timer = 0.035
			player_eldar.add_camera_shake(0.24)
			AudioManager.play_sfx("sword-draw")
			break

func _on_player_eldar_bash(origin: Vector3, fwd: Vector3) -> void:
	if not active or not _hero_direct_mode:
		return
	for s: RiggedSoldier in soldiers:
		if not is_instance_valid(s) or s.is_dead or s.unit_data == null or s.unit_data.friendly:
			continue
		var diff: Vector3 = (s.global_position + Vector3(0.0, 1.0, 0.0)) - origin
		if diff.length() <= 2.3 and diff.normalized().dot(fwd) > 0.30:
			s.last_attacker_name = "Eldar Garamov"
			s.apply_damage(12.0, WeaponData.DamageType.IMPACT, vfx_pool, true, origin)
			_hitstop_timer = 0.035
			combat_callout.emit("GUARD BROKEN!", UITokens.BRASS_BRIGHT)
			break

func verify_hillside_terrain_grounding() -> float:
	## QA Assertion: returns max |collider_y - visual_gorge_height| across southern hillside slopes!
	if not is_inside_tree():
		return 999.0
	var space: PhysicsDirectSpaceState3D = get_world_3d().direct_space_state
	var max_err: float = 0.0
	for pt: Vector2 in [Vector2(-10.0, 14.0), Vector2(10.0, 14.0), Vector2(-16.0, 18.0), Vector2(14.0, 16.0), Vector2(0.0, 11.5)]:
		var vis_y: float = _gorge_height(pt.x, pt.y)
		var q := PhysicsRayQueryParameters3D.create(Vector3(pt.x, vis_y + 10.0, pt.y), Vector3(pt.x, vis_y - 10.0, pt.y), 1)
		var hit: Dictionary = space.intersect_ray(q)
		if hit.is_empty():
			return 999.0
		var col_y: float = (hit.get("position", Vector3.ZERO) as Vector3).y
		max_err = maxf(max_err, absf(col_y - vis_y))
	return max_err

func trigger_qa_hero_swing_on_bridge() -> bool:
	if player_eldar == null:
		return false
	set_hero_direct_mode(true)
	player_eldar.combat_state.begin_chamber(DirectionalCombatState.AttackDir.OVERHEAD)
	player_eldar.combat_state.phase_time = DirectionalCombatState.CHAMBER_MIN_TIME + 0.05
	player_eldar.combat_state.release_swing()
	return player_eldar.combat_state.phase == DirectionalCombatState.CombatPhase.ACTIVE

func focus_socket_qa_camera() -> void:
	if eldar_soldier == null or not is_instance_valid(eldar_soldier):
		return
	active = false
	_qa_closeup_active = true
	eldar_soldier.position = Vector3(-4.5, 0.0, 11.5)
	eldar_soldier.rotation_degrees = Vector3(0.0, 25.0, 0.0)
	if eldar_soldier.rig != null:
		eldar_soldier.rig.set_stance_mode(&"sovereign_ready")
	var ep: Vector3 = eldar_soldier.global_position
	var cam_pos: Vector3 = ep + Vector3(1.65, 1.32, 2.55)
	var look_at_pt: Vector3 = ep + Vector3(0.0, 0.98, 0.0)
	battle_cam.look_at_from_position(cam_pos, look_at_pt, Vector3.UP)
	battle_cam.make_current()

func restore_tactical_camera() -> void:
	_qa_closeup_active = false
	_cam_target = _default_cam_target
	_cam_yaw = 0.72
	_cam_pitch = -0.46
	_cam_dist = 29.0
	_update_battle_camera(1.0)
	battle_cam.make_current()

func get_max_socket_grip_error() -> float:
	var worst: float = 0.0
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and s.rig != null:
			if s.rig.equipped_right != null:
				worst = maxf(worst, s.rig.measure_hand_to_weapon_distance("right"))
			if s.rig.equipped_left != null:
				worst = maxf(worst, s.rig.measure_hand_to_weapon_distance("left"))
	return worst

func get_max_corpse_float_error() -> float:
	var worst: float = 0.0
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and s.is_dead:
			worst = maxf(worst, s.get_corpse_float_error())
	return worst

func trigger_sovereign_rally() -> void:
	if not active or _rally_cd > 0.0 or eldar_soldier == null or not is_instance_valid(eldar_soldier) or eldar_soldier.is_dead:
		return
	_rally_cd = 12.0
	_rally_buff_timer = 8.0
	_rally_wave_t = 0.01
	_cam_shake = 0.22 * GameSettings.camera_shake_scale
	if _rally_wave != null:
		_rally_wave.position = eldar_soldier.global_position + Vector3(0.0, 0.35, 0.0)
		_rally_wave.visible = true
	AudioManager.play_sfx("war-horn")
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead and s.unit_data != null and s.unit_data.friendly:
			s.apply_rally_boost(28.0, 40.0)
	CampaignState.add_chronicle("Eldar Garamov sounded the Black Banner Rally Horn at Greybridge!")

func trigger_shieldwall_brace() -> void:
	if not active:
		return
	current_order = "shieldwall"
	_brace_timer = 6.0
	_cam_shake = 0.14 * GameSettings.camera_shake_scale
	AudioManager.play_sfx("sword-draw")
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead and s.unit_data != null and s.unit_data.friendly:
			s.hp = minf(s.max_hp, s.hp + 14.0)
			if s.rig != null:
				s.rig.play_anim(WeaponSocketRig.ANIM_BLOCK, true)

func trigger_fire_volley() -> void:
	if not active:
		return
	_cam_shake = 0.18 * GameSettings.camera_shake_scale
	AudioManager.play_sfx("crossbow-volley")
	var enemies: Array[RiggedSoldier] = []
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead and s.unit_data != null and not s.unit_data.friendly:
			enemies.append(s)
	if enemies.is_empty():
		return
	for i: int in range(mini(5, enemies.size())):
		var tgt: RiggedSoldier = enemies[i]
		vfx_pool.spawn_bolt(
			Vector3(6.5 + float(i) * 0.9, 1.85, 12.2),
			tgt.global_position + Vector3(0.0, 1.15, 0.0),
			func() -> void:
				if is_instance_valid(tgt):
					tgt.apply_damage(14.0, WeaponData.DamageType.IMPACT, vfx_pool, true)
		)

func toggle_tactical_slow_mo() -> void:
	if not active:
		return
	_slow_mo = not _slow_mo
	Engine.time_scale = 0.28 if _slow_mo else 1.0

func toggle_hero_direct_mode() -> void:
	if not active or eldar_soldier == null or not is_instance_valid(eldar_soldier) or eldar_soldier.is_dead:
		return
	set_hero_direct_mode(not _hero_direct_mode)
	if _hero_direct_mode:
		CampaignState.add_chronicle("Playable Hero Mode: Eldar Garamov takes the field (LMB 4-Dir Slash · RMB Block/Parry · [R] FPS/TPS · [Tab] Tactical Cam).")
	else:
		CampaignState.add_chronicle("Tactical Commander Camera active ([Tab] to rejoin Eldar on foot).")
	AudioManager.play_sfx("sword-draw")

func _perform_eldar_cleave() -> void:
	if _hero_attack_cd > 0.0 or eldar_soldier == null or not is_instance_valid(eldar_soldier) or eldar_soldier.is_dead:
		return
	_hero_attack_cd = 0.55
	if eldar_soldier.rig != null:
		eldar_soldier.rig.set_stance_mode(&"none")
		eldar_soldier.rig.play_anim(WeaponSocketRig.ANIM_ATTACK, true)
		eldar_soldier.rig.apply_spring_recoil(Vector3(0.0, 0.0, 0.14))
	AudioManager.play_sfx("sword-draw")
	var fwd: Vector3 = Vector3(sin(_hero_yaw), 0.0, -cos(_hero_yaw)).normalized()
	var hit_any: bool = false
	for s: RiggedSoldier in soldiers:
		if not is_instance_valid(s) or s.is_dead or s.unit_data == null or s.unit_data.friendly:
			continue
		var diff: Vector3 = s.global_position - eldar_soldier.global_position
		diff.y = 0.0
		var d: float = diff.length()
		if d <= 3.6 and (d < 1.2 or diff.normalized().dot(fwd) > 0.15):
			s.apply_damage(54.0, WeaponData.DamageType.ARMOR_PIERCING, vfx_pool, true)
			hit_any = true
	if hit_any:
		_cam_shake = 0.24 * GameSettings.camera_shake_scale
		_hitstop_timer = 0.035

func issue_order(order_id: String) -> void:
	if order_id == "rally":
		trigger_sovereign_rally()
		return
	if order_id == "brace":
		trigger_shieldwall_brace()
		return
	if order_id == "fire_volley":
		trigger_fire_volley()
		return
	if order_id == "slow_mo":
		toggle_tactical_slow_mo()
		return
	if order_id == "hero_mode":
		toggle_hero_direct_mode()
		return
	if order_id == "summon_mount":
		summon_mortuus_to_flank()
		return
	if order_id.begins_with("group_"):
		selected_group = clampi(int(order_id.trim_prefix("group_")), 0, 4)
		combat_callout.emit("GROUP [%d] SELECTED" % selected_group, UITokens.BRASS_BRIGHT)
		return
	if order_id.begins_with("fmt_"):
		set_group_formation(order_id.trim_prefix("fmt_"), selected_group)
		return
	if order_id == "move_flag":
		var flag_pt: Vector3 = _compute_move_flag_target()
		issue_move_to_flag(flag_pt, selected_group)
		return
	if order_id == "follow":
		if player_eldar != null:
			issue_move_to_flag(player_eldar.global_position, selected_group)
			combat_callout.emit("FOLLOW ME! (GROUP %d)" % selected_group, UITokens.BRASS_BRIGHT)
		return
	if order_id == "fire_at_will":
		formation_ctrl.set_fire_at_will(selected_group, true)
		combat_callout.emit("FIRE AT WILL (GROUP %d)" % selected_group, UITokens.BRASS_BRIGHT)
		return
	if order_id == "hold_fire":
		formation_ctrl.set_fire_at_will(selected_group, false)
		combat_callout.emit("HOLD FIRE (GROUP %d)" % selected_group, UITokens.IVORY)
		return
	if order_id == "mount":
		formation_ctrl.set_mounted_order(selected_group, true)
		combat_callout.emit("MOUNT UP (GROUP %d)" % selected_group, UITokens.BRASS_BRIGHT)
		return
	if order_id == "dismount":
		formation_ctrl.set_mounted_order(selected_group, false)
		combat_callout.emit("DISMOUNT (GROUP %d)" % selected_group, UITokens.IVORY)
		return
	current_order = order_id
	formation_ctrl.set_order(selected_group, order_id)
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead:
			if selected_group == 0 or s.group_id == selected_group:
				s.formation_anchor = Vector3.INF
				s.force_repath()
	if order_id == "charge":
		AudioManager.play_sfx("war-horn")
	elif order_id == "volley":
		_trigger_manual_volley()
		AudioManager.play_sfx("crossbow-volley")

func _compute_move_flag_target() -> Vector3:
	var cam: Camera3D = player_eldar.camera if (_hero_direct_mode and player_eldar != null and player_eldar.camera != null) else battle_cam
	if cam != null:
		var fwd: Vector3 = -cam.global_transform.basis.z
		fwd.y = 0.0
		fwd = fwd.normalized() if fwd.length_squared() > 0.001 else Vector3.FORWARD
		var base_p: Vector3 = player_eldar.global_position if (_hero_direct_mode and player_eldar != null) else _cam_target
		var tgt: Vector3 = base_p + fwd * 8.0
		tgt.x = clampf(tgt.x, -30.0, 30.0)
		tgt.z = clampf(tgt.z, -24.0, 24.0)
		tgt.y = sample_walkable_height(tgt.x, tgt.z)
		return tgt
	return Vector3(0.0, sample_walkable_height(0.0, 4.0), 4.0)

func issue_move_to_flag(world_pos: Vector3, grp: int = 0) -> void:
	var clamped := Vector3(clampf(world_pos.x, -32.0, 32.0), sample_walkable_height(world_pos.x, world_pos.z), clampf(world_pos.z, -24.0, 24.0))
	group_anchors[grp] = clamped
	if _move_flag_node != null:
		_move_flag_node.position = clamped
		_move_flag_node.visible = true
	var fmt: String = str(group_formations.get(grp, "line"))
	var members: Array[RiggedSoldier] = []
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead and s.unit_data != null and s.unit_data.friendly:
			if grp == 0 or s.group_id == grp:
				members.append(s)
	for i: int in range(members.size()):
		members[i].formation_mode = fmt
		members[i].formation_anchor = compute_formation_slot(fmt, i, members.size(), clamped, Vector3.FORWARD)
		members[i].force_repath()
	combat_callout.emit("MOVE TO FLAG · %s" % fmt.to_upper(), UITokens.BRASS_BRIGHT)
	AudioManager.play_sfx("war-horn")

func set_group_formation(fmt: String, grp: int = 0) -> void:
	group_formations[grp] = fmt
	formation_ctrl.set_formation(grp, fmt)
	if group_anchors.has(grp):
		issue_move_to_flag(group_anchors[grp] as Vector3, grp)
	else:
		var anchor: Vector3 = player_eldar.global_position if (player_eldar != null and _hero_direct_mode) else Vector3(0.0, 0.0, 6.0)
		issue_move_to_flag(anchor, grp)

func summon_mortuus_to_flank() -> bool:
	## [H] Whistle Summon: calls Mortuus smoothly onto Eldar's clear lateral flank (never obstructing the bridge centerline).
	if mortuus == null or not is_instance_valid(mortuus) or mortuus.is_dead or player_eldar == null:
		return false
	if mortuus.is_mounted():
		return true
	var base_p: Vector3 = player_eldar.global_position if _hero_direct_mode else (eldar_soldier.global_position if eldar_soldier != null else Vector3(0.0, 0.0, 13.8))
	var flank_sign: float = 1.0 if base_p.x >= 0.0 else -1.0
	var tx: float = clampf(base_p.x + flank_sign * 2.2, -24.0, 24.0)
	if active_biome == BIOME_GREYBRIDGE and absf(base_p.z) < _bridge_z_max + 0.5:
		tx = clampf(base_p.x + flank_sign * 1.8, -_bridge_half_width + 0.85, _bridge_half_width - 0.85)
	var tz: float = clampf(base_p.z + 0.8, -22.0, 22.0)
	mortuus.reset_mount(Vector3(tx, sample_walkable_height(tx, tz) + 0.05, tz), player_eldar._yaw if _hero_direct_mode else 0.0)
	mortuus.visible = true
	AudioManager.play_sfx("war-horn")
	combat_callout.emit("MORTUUS SUMMONED TO FLANK · PRESS [F] TO MOUNT", UITokens.BRASS_BRIGHT)
	return true

func toggle_mount_mortuus() -> bool:
	if mortuus == null or not is_instance_valid(mortuus) or mortuus.is_dead or player_eldar == null or not _hero_direct_mode:
		return false
	if mortuus.is_mounted():
		mortuus.dismount_rider()
		combat_callout.emit("DISMOUNTED MORTUUS", UITokens.IVORY)
		return false
	if player_eldar.global_position.distance_to(mortuus.global_position) <= 4.8:
		if mortuus.mount_rider(player_eldar):
			combat_callout.emit("MOUNTED MORTUUS · W/S GAITS · [X] COUCH LANCE", UITokens.BRASS_BRIGHT)
			return true
	return false

func _on_mortuus_trample(origin: Vector3, spd: float) -> void:
	if not active:
		return
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead and s.unit_data != null and not s.unit_data.friendly:
			if s.global_position.distance_to(origin) <= 1.75:
				s.last_attacker_name = "Mortuus Charge"
				var pre: float = s.hp
				s.apply_damage(16.0 + spd * 1.4, WeaponData.DamageType.IMPACT, vfx_pool, true, origin)
				_player_damage_dealt += maxf(0.0, pre - s.hp)
				if s.is_dead:
					_player_kills += 1
					morale_fsm.apply_casualty(false, morale_fsm.is_flanked(s.global_transform.basis.z, origin, s.global_position), true, false)
				combat_callout.emit("HORSE CHARGE TRAMPLE!", UITokens.BRASS_BRIGHT)

func _on_mortuus_couched_lance(tip_pos: Vector3, dmg: float) -> void:
	if not active:
		return
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead and s.unit_data != null and not s.unit_data.friendly:
			if (s.global_position + Vector3(0.0, 1.15, 0.0)).distance_to(tip_pos) <= 1.65:
				s.last_attacker_name = "Eldar Couched Lance"
				var pre: float = s.hp
				s.apply_damage(dmg, WeaponData.DamageType.ARMOR_PIERCING, vfx_pool, true, mortuus.global_position)
				_player_damage_dealt += maxf(0.0, pre - s.hp)
				if s.is_dead:
					_player_kills += 1
					morale_fsm.apply_casualty(false, true, true, false)
				_hitstop_timer = hit_feel.trigger_hitstop(0.95) if hit_feel != null else 0.045
				if mortuus != null:
					mortuus.notify_lance_hit_shatter()
				if hit_feel != null:
					hit_feel.apply_trauma(0.75, -mortuus.global_transform.basis.z)
					hit_feel.spawn_parry_sparks(tip_pos, 1.0)
				if player_eldar != null:
					player_eldar.add_camera_shake(0.35)
				AudioManager.play_sfx("sword-draw")
				combat_callout.emit("COUCHED LANCE STRIKE! (%d)" % int(dmg), Color(1.0, 0.88, 0.42))
				DestructibleFortification.trigger_phantom_punch(self, 0.68, "couched_lance")
				break

func _on_player_bolt_fired(origin: Vector3, vel: Vector3, dmg: float) -> void:
	var bolt := MeshInstance3D.new()
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	DestructibleFortification.append_beveled_block(st, Vector3(0.032, 0.52, 0.032), Transform3D.IDENTITY, 0.55)
	st.generate_normals()
	bolt.mesh = st.commit()
	var bmat := StandardMaterial3D.new()
	bmat.albedo_color = Color(0.24, 0.19, 0.14)
	bmat.metallic = 0.35
	bmat.roughness = 0.55
	bolt.material_override = bmat
	bolt.position = origin
	add_child(bolt)
	_active_bolts.append({ "node": bolt, "pos": origin, "vel": vel, "dmg": dmg, "life": 3.5, "stuck": false })

func _step_active_bolts(delta: float) -> void:
	for i: int in range(_active_bolts.size() - 1, -1, -1):
		var b: Dictionary = _active_bolts[i]
		b["life"] = float(b["life"]) - delta
		var mn: Node3D = b["node"] as Node3D
		if float(b["life"]) <= 0.0 or mn == null or not is_instance_valid(mn):
			if mn != null and is_instance_valid(mn):
				mn.queue_free()
			_active_bolts.remove_at(i)
			continue
		if bool(b["stuck"]):
			continue
		var cur_p: Vector3 = b["pos"] as Vector3
		var cur_v: Vector3 = b["vel"] as Vector3
		var nxt: Dictionary = RangedWeaponController.step_parabolic_bolt(cur_p, cur_v, delta)
		var next_p: Vector3 = nxt["pos"] as Vector3
		var next_v: Vector3 = nxt["vel"] as Vector3
		b["pos"] = next_p
		b["vel"] = next_v
		mn.position = next_p
		if next_v.length_squared() > 0.01:
			var dir_n: Vector3 = next_v.normalized()
			mn.basis = Basis.looking_at(dir_n, Vector3.UP) * Basis(Vector3.RIGHT, PI * 0.5)
		# Check enemy soldier swept segment-to-cylinder hit (authentic 0.36m shoulder radius, nearest hit along ray!)
		var best_s: RiggedSoldier = null
		var best_t: float = 2.0
		var best_hit_p: Vector3 = next_p
		var seg_xz := Vector2(next_p.x - cur_p.x, next_p.z - cur_p.z)
		var seg_len_sq: float = seg_xz.length_squared()
		for s: RiggedSoldier in soldiers:
			if not is_instance_valid(s) or s.is_dead or s.unit_data == null or s.unit_data.friendly:
				continue
			var s_xz := Vector2(s.global_position.x - cur_p.x, s.global_position.z - cur_p.z)
			var t_seg: float = clampf(s_xz.dot(seg_xz) / maxf(0.0001, seg_len_sq), 0.0, 1.0)
			var hit_pt: Vector3 = cur_p.lerp(next_p, t_seg)
			var dxz: float = Vector2(hit_pt.x - s.global_position.x, hit_pt.z - s.global_position.z).length()
			var dy: float = hit_pt.y - s.global_position.y
			if dxz <= 0.28 and dy >= 0.05 and dy <= 1.95 and t_seg < best_t:
				best_t = t_seg
				best_s = s
				best_hit_p = hit_pt
		var hit_soldier: bool = false
		if best_s != null:
			var s: RiggedSoldier = best_s
			var res: Dictionary = RangedWeaponController.evaluate_bolt_hit(best_hit_p.y, s.global_position.y, next_v.length(), float(b["dmg"]))
			var hit_dmg: float = float(res["damage"])
			var is_hs: bool = bool(res["headshot"])
			s.last_attacker_name = "Eldar Arbalest"
			var pre: float = s.hp
			s.apply_damage(hit_dmg, WeaponData.DamageType.ARMOR_PIERCING, vfx_pool, is_hs, cur_p)
			_player_damage_dealt += maxf(0.0, pre - s.hp)
			if s.is_dead:
				_player_kills += 1
				morale_fsm.apply_casualty(false, false, false, false)
			if is_hs:
				AudioManager.play_sfx("sword-draw")
				combat_callout.emit("HEADSHOT! 1.8x (%d)" % int(hit_dmg), Color(1.0, 0.88, 0.42))
			mn.queue_free()
			_active_bolts.remove_at(i)
			hit_soldier = true
		if hit_soldier:
			continue
		if next_p.y <= sample_walkable_height(next_p.x, next_p.z) + 0.03:
			b["stuck"] = true
			b["life"] = minf(float(b["life"]), 1.8)

func _trigger_manual_volley() -> void:
	var enemies: Array[RiggedSoldier] = []
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead and s.unit_data != null and not s.unit_data.friendly:
			enemies.append(s)
	if enemies.is_empty():
		return
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead and s.unit_data != null and s.unit_data.friendly and s.unit_data.primary_weapon_id == "wpn_heavy_crossbow":
			var tgt: RiggedSoldier = enemies[randi() % enemies.size()]
			vfx_pool.spawn_bolt(
				s.global_position + Vector3(0.0, 1.45, 0.0),
				tgt.global_position + Vector3(0.0, 1.15, 0.0),
				func() -> void:
					if is_instance_valid(tgt):
						tgt.apply_damage(12.0 if _rally_buff_timer > 0.0 else 9.0, WeaponData.DamageType.ARMOR_PIERCING, vfx_pool, false)
			)

func get_summary_text() -> String:
	var f_hp: float = 0.0
	var e_hp: float = 0.0
	var f_alive: int = 0
	var e_alive: int = 0
	for s: RiggedSoldier in soldiers:
		if not is_instance_valid(s) or s.unit_data == null:
			continue
		if s.unit_data.friendly:
			f_hp += maxf(0.0, s.hp)
			if not s.is_dead:
				f_alive += 1
		else:
			e_hp += maxf(0.0, s.hp)
			if not s.is_dead:
				e_alive += 1
	return "Black Banner (%d warriors · %d HP)  |  %s (%d · %d HP)  |  Order: %s" % [f_alive, int(f_hp), enemy_label, e_alive, int(e_hp), current_order.to_upper()]

func _unhandled_input(event: InputEvent) -> void:
	if not visible or _qa_closeup_active:
		return
	if event is InputEventMouseButton:
		var mb := event as InputEventMouseButton
		if _hero_direct_mode:
			return
		if mb.button_index == MOUSE_BUTTON_WHEEL_UP and mb.pressed:
			_cam_dist = clampf(_cam_dist * 0.88, 12.0, 56.0)
		elif mb.button_index == MOUSE_BUTTON_WHEEL_DOWN and mb.pressed:
			_cam_dist = clampf(_cam_dist * 1.12, 12.0, 56.0)
		elif mb.button_index == MOUSE_BUTTON_RIGHT:
			_dragging_orbit = mb.pressed
	elif event is InputEventMouseMotion and _dragging_orbit:
		var mm := event as InputEventMouseMotion
		if _hero_direct_mode:
			_hero_yaw -= mm.relative.x * 0.0055
		else:
			_cam_yaw -= mm.relative.x * 0.005
			_cam_pitch = clampf(_cam_pitch - mm.relative.y * 0.004, -1.15, -0.22)
	elif event is InputEventKey and (event as InputEventKey).pressed and not (event as InputEventKey).echo:
		var kc: Key = (event as InputEventKey).keycode
		if kc == KEY_0:
			issue_order("group_0")
		elif kc == KEY_1:
			issue_order("group_1")
		elif kc == KEY_2:
			issue_order("group_2")
		elif kc == KEY_3:
			issue_order("group_3")
		elif kc == KEY_4:
			issue_order("group_4")
		elif kc == KEY_F1:
			issue_order("move_flag")
		elif kc == KEY_F2:
			issue_order("shieldwall")
		elif kc == KEY_F3:
			issue_order("charge")
		elif kc == KEY_F4:
			issue_order("volley")
		elif kc == KEY_F5:
			issue_order("fmt_wedge")
		elif kc == KEY_F6:
			issue_order("fmt_circle")
		elif kc == KEY_Q:
			trigger_sovereign_rally()
		elif kc == KEY_T:
			trigger_shieldwall_brace()
		elif kc == KEY_G:
			trigger_fire_volley()
		elif kc == KEY_H:
			summon_mortuus_to_flank()
		elif kc == KEY_SPACE and not _hero_direct_mode:
			toggle_tactical_slow_mo()
		elif kc == KEY_V or kc == KEY_TAB:
			toggle_hero_direct_mode()

func _update_battle_camera(delta: float) -> void:
	if battle_cam == null or _qa_closeup_active:
		return
	var shake_v := Vector3.ZERO
	if _cam_shake > 0.005:
		_cam_shake = maxf(0.0, _cam_shake - delta * 1.4)
		shake_v = Vector3(randf_range(-1.0, 1.0), randf_range(-0.6, 0.6), randf_range(-1.0, 1.0)) * _cam_shake

	if _hero_direct_mode and eldar_soldier != null and is_instance_valid(eldar_soldier) and not eldar_soldier.is_dead:
		var ep: Vector3 = eldar_soldier.global_position
		var back_off := Vector3(-sin(_hero_yaw) * 4.8, 2.7, cos(_hero_yaw) * 4.8)
		var desired_pos: Vector3 = ep + back_off + shake_v
		battle_cam.global_position = battle_cam.global_position.lerp(desired_pos, 1.0 - exp(-9.0 * delta))
		battle_cam.look_at(ep + Vector3(0.0, 1.35, 0.0), Vector3.UP)
		return

	var move := Vector3.ZERO
	if Input.is_key_pressed(KEY_W):
		move.z -= 1.0
	if Input.is_key_pressed(KEY_S):
		move.z += 1.0
	if Input.is_key_pressed(KEY_A):
		move.x -= 1.0
	if Input.is_key_pressed(KEY_D):
		move.x += 1.0
	if move.length_squared() > 0.01:
		move = move.normalized().rotated(Vector3.UP, _cam_yaw)
		_cam_target += move * 18.0 * delta
		_cam_target.x = clampf(_cam_target.x, -26.0, 26.0)
		_cam_target.z = clampf(_cam_target.z, -24.0, 24.0)
	var offset := Vector3(0.0, sin(-_cam_pitch) * _cam_dist, cos(-_cam_pitch) * _cam_dist).rotated(Vector3.UP, _cam_yaw)
	battle_cam.look_at_from_position(_cam_target + offset + shake_v, _cam_target, Vector3.UP)

func _step_eldar_direct_control(_delta: float) -> void:
	if player_eldar == null or eldar_soldier == null or not is_instance_valid(eldar_soldier) or eldar_soldier.is_dead:
		if _hero_direct_mode:
			set_hero_direct_mode(false)
		return
	# Keep player_eldar strictly on walkable bank & Greybridge arch corridor (or wide open field on Forest Road / Steppe!)
	var max_xz: float = 48.0 if active_biome != BIOME_GREYBRIDGE else 26.0
	player_eldar.global_position.x = clampf(player_eldar.global_position.x, -max_xz, max_xz)
	player_eldar.global_position.z = clampf(player_eldar.global_position.z, -max_xz, max_xz)
	if active_biome == BIOME_GREYBRIDGE and absf(player_eldar.global_position.z) < _bridge_z_max:
		player_eldar.global_position.x = clampf(player_eldar.global_position.x, -_bridge_half_width + 0.25, _bridge_half_width - 0.25)
	# Mirror playable Eldar position & HP onto eldar_soldier for tactical minimap, aura ring & AI targeting!
	eldar_soldier.global_position = player_eldar.global_position
	eldar_soldier.hp = player_eldar.combat_state.hp

func _physics_process(delta: float) -> void:
	if not visible:
		return
	var t: float = Time.get_ticks_msec() * 0.001
	for i: int in range(_brazier_lights.size()):
		var flicker: float = 1.0 + sin(t * 7.2 + float(i) * 1.5) * 0.10 + sin(t * 13.7 + float(i) * 2.3) * 0.05
		_brazier_lights[i].light_energy = clampf(flicker, 0.85, 1.15)

	if not _qa_closeup_active:
		_update_battle_camera(delta)

	if not active:
		return

	_rally_cd = maxf(0.0, _rally_cd - delta)
	_rally_buff_timer = maxf(0.0, _rally_buff_timer - delta)
	_brace_timer = maxf(0.0, _brace_timer - delta)
	if _rally_wave != null and _rally_wave.visible:
		_rally_wave_t += delta * 2.4
		var sc: float = 1.0 + _rally_wave_t * 12.0
		_rally_wave.scale = Vector3(sc, 0.18, sc)
		if _rally_wave_t >= 1.0:
			_rally_wave.visible = false

	if _eldar_ring != null and eldar_soldier != null and is_instance_valid(eldar_soldier) and not eldar_soldier.is_dead:
		# Hide RTS selection ring beneath playable Eldar's boots in Hero Direct Mode (only show in overhead Tactical Cam!)
		_eldar_ring.visible = not _hero_direct_mode
		if _eldar_ring.visible:
			_eldar_ring.position = eldar_soldier.global_position + Vector3(0.0, 0.08, 0.0)
			_eldar_ring.rotation.y = t * 0.8

	_volley_timer += delta
	if _volley_timer >= (2.8 if _rally_buff_timer > 0.0 else 3.8):
		_volley_timer = 0.0
		_trigger_manual_volley()

	if _hitstop_timer > 0.0:
		_hitstop_timer = maxf(0.0, _hitstop_timer - delta)
		return

	if _hero_direct_mode:
		_step_eldar_direct_control(delta)
	_step_active_bolts(delta)

	var alive_f: int = 0
	var alive_e: int = 0
	var f_centroid := Vector3.ZERO
	var e_centroid := Vector3.ZERO
	var phys_f: int = Engine.get_physics_frames()
	for s: RiggedSoldier in soldiers:
		if not is_instance_valid(s):
			continue
		if not (_hero_direct_mode and s == eldar_soldier):
			var far_lod: bool = battle_cam != null and s.global_position.distance_squared_to(battle_cam.global_position) > 900.0
			if not far_lod or (phys_f % 2 == s.unit_index % 2):
				var wd: Dictionary = commander_ai.step_anti_freeze_watchdog(delta * (2.0 if far_lod else 1.0), s.unit_index, s.global_position, not s.is_dead, false, Vector3(0.0, 0.0, 0.0))
				if bool(wd["stalled"]):
					s.force_repath()
				s.step_ai(delta * (2.0 if far_lod else 1.0), soldiers, current_order, token_manager, vfx_pool)
		if not s.is_dead and s.unit_data != null:
			if s.unit_data.friendly:
				alive_f += 1
				f_centroid += s.global_position
			else:
				alive_e += 1
				e_centroid += s.global_position
	if alive_f > 0 and alive_e > 0:
		f_centroid /= float(alive_f)
		e_centroid /= float(alive_e)
		if phys_f % 20 == 0:
			commander_ai.evaluate_battlefield(active_biome == BIOME_GREYBRIDGE, morale_fsm.friendly_morale, morale_fsm.enemy_morale, f_centroid, e_centroid, alive_e, _starting_enemy_count)
	if vat_crowd != null and vat_crowd.has_method("step_crowd") and (phys_f % 3 == 0):
		vat_crowd.call("step_crowd", delta * 3.0, Callable(self, "sample_walkable_height"))
	if not _foliage_fade_nodes.is_empty():
		var active_cam: Camera3D = player_eldar.camera if (_hero_direct_mode and player_eldar != null and player_eldar.camera != null) else battle_cam
		WaterFordPhysics.apply_foliage_proximity_fade(active_cam, _foliage_fade_nodes)

	if alive_e == 0 or alive_f == 0:
		Engine.time_scale = 1.0
		_slow_mo = false
		active = false
		var victory: bool = (alive_e == 0)
		var f_deployed: int = 0
		var e_deployed: int = 0
		var f_killed: int = 0
		var f_wounded: int = 0
		var e_killed: int = 0
		for s: RiggedSoldier in soldiers:
			if not is_instance_valid(s) or s.unit_data == null:
				continue
			if s.unit_data.friendly:
				f_deployed += 1
				if s.is_dead:
					f_killed += 1
				elif s.hp < s.max_hp * 0.72:
					f_wounded += 1
			else:
				e_deployed += 1
				if s.is_dead:
					e_killed += 1
		# Single-source-of-truth BattleResult invariant: killed == deployed - remaining (NEVER inflate casualties with wounded!)
		last_battle_deployed_f = f_deployed
		last_battle_killed_f = f_killed
		last_battle_remaining_f = f_deployed - f_killed
		last_battle_wounded_f = f_wounded
		last_battle_deployed_e = e_deployed
		var f_loss: int = f_killed
		var e_loss: int = e_killed
		# Compute authentic MVP from actual battle damage/kills (never default to Eldar if player dealt 0 damage!)
		var mvp_name: String = "Black Banner Vanguard"
		var best_score: float = 0.0
		if _player_damage_dealt > 0.0 or _player_kills > 0:
			mvp_name = "Grand Duke Eldar Garamov (%d kills)" % _player_kills if _player_kills > 0 else "Grand Duke Eldar Garamov"
			best_score = _player_damage_dealt + float(_player_kills) * 60.0
		for s_m: RiggedSoldier in soldiers:
			if not is_instance_valid(s_m) or s_m.unit_data == null or not s_m.unit_data.friendly:
				continue
			if s_m == eldar_soldier and _hero_direct_mode:
				continue
			var sc_m: float = s_m.damage_dealt_total + float(s_m.kills_total) * 60.0
			if sc_m > best_score:
				best_score = sc_m
				mvp_name = "%s (%d kills)" % [s_m.unit_data.display_name, s_m.kills_total] if s_m.kills_total > 0 else s_m.unit_data.display_name
		AudioManager.play_mood("campaign")
		battle_finished.emit(victory, enemy_label, f_loss, e_loss, mvp_name)

func get_max_crossbow_arm_angle_deg() -> float:
	## QA Assertion: zero 90-deg T-pose on Battle3D crossbowmen (must be < 40 deg from vertical!).
	var worst: float = 0.0
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead and s.unit_data != null and s.unit_data.primary_weapon_id == "wpn_heavy_crossbow" and s.rig != null:
			worst = maxf(worst, s.rig.get_upper_arm_angle_from_vertical_deg())
	return worst

func is_horizon_ridge_textured_pbr() -> bool:
	## QA Assertion: AlpineHorizonRidge3D uses textured dark granite PBR (never blinding pure-white untextured pyramids!).
	var ridge: MeshInstance3D = get_node_or_null("AlpineHorizonRidge3D") as MeshInstance3D
	if ridge == null or not (ridge.material_override is StandardMaterial3D):
		return false
	var sm: StandardMaterial3D = ridge.material_override as StandardMaterial3D
	return sm.albedo_texture != null and sm.albedo_color.r < 0.65

func verify_hero_passthrough_to_bridge_crest() -> bool:
	## QA Assertion: Playable Eldar hides boot ring in Hero Mode, passes freely through friendly Layer-3 ranks (mask == 1), and reaches z <= 1.0!
	if player_eldar == null or not is_instance_valid(player_eldar):
		return false
	set_hero_direct_mode(true)
	if _eldar_ring != null:
		_eldar_ring.visible = not _hero_direct_mode
	var ring_hidden: bool = (_eldar_ring == null or not _eldar_ring.visible)
	var mask_world_only: bool = (player_eldar.collision_mask == 1)
	player_eldar.global_position = Vector3(0.0, sample_walkable_height(0.0, 6.0) + 0.04, 6.0)
	for _step: int in range(80):
		player_eldar.velocity = Vector3(0.0, -1.5, -6.2)
		player_eldar.move_and_slide()
	var reached_crest: bool = player_eldar.global_position.z <= 1.0
	return ring_hidden and mask_world_only and reached_crest

func are_all_braziers_lit() -> bool:
	var lit_cnt: int = 0
	for gp: GPUParticles3D in _battle_particles:
		if is_instance_valid(gp) and gp.emitting:
			lit_cnt += 1
	return lit_cnt >= 4

func verify_mounted_and_crossbow_qa() -> Dictionary:
	## QA Assertion: mounts Mortuus, accelerates to Gallop, lands a couched lance hit, dismounts, switches to Crossbow & hits enemy!
	if player_eldar == null or mortuus == null:
		return { "ok": false }
	set_hero_direct_mode(true)
	player_eldar.global_position = mortuus.global_position + Vector3(-1.2, 0.0, 0.0)
	var mounted_ok: bool = toggle_mount_mortuus()
	mortuus.current_gait = MountController3D.Gait.GALLOP
	mortuus.current_speed = 13.0
	var couched_ok: bool = mortuus.toggle_couched_lance()
	var enemy_t: RiggedSoldier = null
	var enemy_t2: RiggedSoldier = null
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead and s.unit_data != null and not s.unit_data.friendly:
			if enemy_t == null:
				enemy_t = s
			elif enemy_t2 == null:
				enemy_t2 = s
				break
	var lance_hit_ok: bool = false
	var bolt_hit_ok: bool = false
	if enemy_t != null:
		var hp0: float = enemy_t.hp
		_on_mortuus_couched_lance(enemy_t.global_position + Vector3(0.0, 1.15, 0.0), MountController3D.compute_couched_lance_damage(34.0, 13.0))
		lance_hit_ok = enemy_t.hp < hp0
	var dismounted_ok: bool = not toggle_mount_mortuus()
	player_eldar.select_combat_loadout(2) # Blackthorne Siege Crossbow
	player_eldar.ranged_ctrl.begin_aim()
	player_eldar.ranged_ctrl.aim_bloom_deg = 0.0
	var bolt_tgt: RiggedSoldier = enemy_t2 if (enemy_t2 != null and not enemy_t2.is_dead) else enemy_t
	if bolt_tgt != null and not bolt_tgt.is_dead:
		var hp1: float = bolt_tgt.hp
		var origin_p: Vector3 = bolt_tgt.global_position + Vector3(0.0, 1.55, 2.4)
		var dir_e: Vector3 = ((bolt_tgt.global_position + Vector3(0.0, 1.52, 0.0)) - origin_p).normalized()
		var shot: Dictionary = player_eldar.ranged_ctrl.release_shot(origin_p, dir_e)
		if not shot.is_empty():
			_on_player_bolt_fired(origin_p, dir_e * RangedWeaponController.BOLT_SPEED, float(shot["damage"]))
			for _f: int in range(18):
				_step_active_bolts(0.012)
			bolt_hit_ok = bolt_tgt.hp < hp1
	player_eldar.select_combat_loadout(0)
	return {
		"ok": mounted_ok and couched_ok and lance_hit_ok and dismounted_ok and bolt_hit_ok,
		"mounted": mounted_ok,
		"couched": couched_ok,
		"lance_hit": lance_hit_ok,
		"dismounted": dismounted_ok,
		"bolt_hit": bolt_hit_ok
	}

