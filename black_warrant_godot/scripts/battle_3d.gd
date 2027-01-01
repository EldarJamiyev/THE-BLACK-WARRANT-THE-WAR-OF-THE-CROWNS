extends Node3D
## Battle3D — Real-Time 3D Tactical Battlefield Coordinator (< 650L, Strangler-Decomposed).
## Delegates terrain/bridge/biomes to BattleBiomeBuilder, props/flora to BattlePropsBuilder,
## spawning/VAT to BattleUnitSpawner, and melee/ballistics/finalization to BattleCombatLoop.
## Wires TrackStampPool (64 pooled hoof/boot decals), soft shadows, nordic_dawn.hdr Sky IBL,
## and PlanarWaterReflection (shared contract with world-visuals-audio).

signal battle_finished(victory: bool, enemy_name: String, friendly_losses: int, enemy_losses: int, mvp_name: String)
signal combat_callout(msg: String, col: Color)

const BIOME_GREYBRIDGE: String = "greybridge_arch"
const BIOME_FOREST_ROAD: String = "alpine_forest_road"
const BIOME_STEPPE: String = "eastern_steppe_plain"
const VATCrowdRendererScript := preload("res://src/battle/vat_crowd_renderer.gd")
const TrackStampPoolScript := preload("res://src/visuals/track_stamp_pool.gd")
const BiomeBuilder := preload("res://src/battle/battle_biome_builder.gd")
const PropsBuilder := preload("res://src/battle/battle_props_builder.gd")
const UnitSpawner := preload("res://src/battle/battle_unit_spawner.gd")
const CombatLoop := preload("res://src/battle/battle_combat_loop.gd")
const PLANAR_WATER_PATH: String = "res://src/visuals/planar_water_reflection.gd"
const ATMOSPHERIC_SNOW_PATH: String = "res://src/visuals/atmospheric_snow_system.gd"
const NORDIC_DAWN_HDRI: String = "res://assets/hdri/nordic_dawn.hdr"

var battle_cam: Camera3D
var player_eldar: EldarController = null
var mortuus: MountController3D = null
var vat_crowd: Node3D = null
var command_wheel: CommandWheel3D = null
var track_pool: Node3D = null
var planar_water: Node3D = null
var atmospheric_snow: Node3D = null
var formation_ctrl: FormationController = FormationController.new()
var morale_fsm: MoraleRoutingFSM = MoraleRoutingFSM.new()
var commander_ai: BattleCommanderAI = BattleCommanderAI.new()
var water_physics: WaterFordPhysics = WaterFordPhysics.new()
var hit_feel: HitFeelDirector = null
var projectile_pool: ProjectilePool = null
var practice_skirmish_mode: bool = false
var active_biome: String = BIOME_GREYBRIDGE
var selected_group: int = 0
var group_formations: Dictionary = { 0: "shieldwall", 1: "shieldwall", 2: "loose", 3: "wedge", 4: "circle" }
var group_anchors: Dictionary = {}
var soldiers: Array[RiggedSoldier] = []
var vfx_pool: VfxPool
var token_manager: AttackTokenManager
var current_order: String = "shieldwall"
var active: bool = false
var enemy_label: String = "Hostile Frontier Vanguard"
var eldar_soldier: RiggedSoldier = null
var last_battle_deployed_f: int = 11
var last_battle_remaining_f: int = 11
var last_battle_killed_f: int = 0
var last_battle_wounded_f: int = 0
var last_battle_deployed_e: int = 10

var _starting_enemy_count: int = 10
var _foliage_fade_nodes: Array[Node3D] = []
var _move_flag_node: Node3D = null
var _active_bolts: Array[Dictionary] = []
var _greybridge_nodes: Array[Node3D] = []
var _forest_biome_root: Node3D = null
var _steppe_biome_root: Node3D = null
var _forest_collider: StaticBody3D = null
var _steppe_collider: StaticBody3D = null
var _player_damage_dealt: float = 0.0
var _player_kills: int = 0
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
var _arena_bodies: Array[StaticBody3D] = []
var _battle_sun: DirectionalLight3D = null
var _grass_mmi: MultiMeshInstance3D = null
var _battle_particles: Array[GPUParticles3D] = []
var _river_mat: ShaderMaterial = null
var _boot_stamp_cd: float = 0.0
var _boot_left: bool = false
var _sky_env: WorldEnvironment = null

func _set_arena_collision_enabled(enabled: bool) -> void:
	for b: StaticBody3D in _arena_bodies:
		if is_instance_valid(b):
			b.collision_layer = 1 if enabled else 0

func _ready() -> void:
	visible = false
	token_manager = AttackTokenManager.new(); token_manager.name = "AttackTokenManager"; add_child(token_manager)
	vfx_pool = VfxPool.new(); vfx_pool.name = "VfxPool"; add_child(vfx_pool)
	hit_feel = HitFeelDirector.new(); hit_feel.name = "BattleHitFeelDirector"; add_child(hit_feel)
	projectile_pool = ProjectilePool.new(); projectile_pool.name = "BattleProjectilePool"; add_child(projectile_pool)
	vat_crowd = VATCrowdRendererScript.new() as Node3D; vat_crowd.name = "VATCrowdRenderer"; add_child(vat_crowd)
	command_wheel = CommandWheel3D.new(); command_wheel.name = "TacticalCommandWheel3D"; add_child(command_wheel)
	track_pool = TrackStampPoolScript.new() as Node3D; track_pool.name = "BattleTrackStampPool"; add_child(track_pool)
	water_physics.configure_river(0.0, _bridge_half_width, _bridge_z_max)

	_build_arena()
	_setup_battle_sky_ibl()
	_setup_planar_water()
	_setup_atmospheric_snow()
	var extras: Dictionary = BiomeBuilder.build_extra_biomes_and_flag(self)
	_forest_biome_root = extras["forest_root"] as Node3D
	_forest_collider = extras["forest_col"] as StaticBody3D
	_steppe_biome_root = extras["steppe_root"] as Node3D
	_steppe_collider = extras["steppe_col"] as StaticBody3D
	_move_flag_node = extras["move_flag"] as Node3D
	for nm: String in ["CurvedGorgeRiver3D", "GreybridgeCrossingGLB"]:
		var n: Node3D = get_node_or_null(nm) as Node3D
		if n != null: _greybridge_nodes.append(n)

	player_eldar = EldarController.new(); player_eldar.name = "BattlePlayableEldar"
	player_eldar.visible = false; player_eldar.active_control = false; add_child(player_eldar)
	player_eldar.combat_swing_tick.connect(_on_player_eldar_swing_tick)
	player_eldar.combat_bash_triggered.connect(_on_player_eldar_bash)
	player_eldar.ranged_bolt_fired.connect(_on_player_bolt_fired)
	player_eldar.mount_toggle_requested.connect(toggle_mount_mortuus)

	mortuus = MountController3D.new(); mortuus.name = "MortuusWarhorse3D"
	mortuus.visible = false; mortuus.water_physics = water_physics; mortuus.track_pool = track_pool
	add_child(mortuus)
	mortuus.charge_trample_tick.connect(_on_mortuus_trample)
	mortuus.lance_impact_tick.connect(_on_mortuus_couched_lance)
	mortuus.horse_fell.connect(func() -> void: combat_callout.emit("MORTUUS FALLEN — FIGHTING ON FOOT!", Color(0.95, 0.52, 0.44)))

	_collect_battle_particles(self)
	_set_battle_particles_emitting(false)

func _exit_tree() -> void:
	if planar_water != null and is_instance_valid(planar_water) and planar_water.has_method("shutdown"):
		planar_water.call("shutdown")
	if atmospheric_snow != null and is_instance_valid(atmospheric_snow) and atmospheric_snow.has_method("shutdown"):
		atmospheric_snow.call("shutdown")
	if track_pool != null and is_instance_valid(track_pool):
		track_pool.clear_all()
	var exit_tree: SceneTree = get_tree()
	if exit_tree != null:
		exit_tree.call_group("cinematic_post_fx", "set_velocity_mps", 0.0)

func _setup_atmospheric_snow() -> void:
	if not ResourceLoader.exists(ATMOSPHERIC_SNOW_PATH):
		return
	var sn_scr: Script = ResourceLoader.load(ATMOSPHERIC_SNOW_PATH) as Script
	if sn_scr == null:
		return
	atmospheric_snow = sn_scr.new() as Node3D
	if atmospheric_snow != null:
		atmospheric_snow.name = "BattleAtmosphericSnow"
		add_child(atmospheric_snow)
		if atmospheric_snow.has_method("configure_for_season"):
			atmospheric_snow.call("configure_for_season", "winter", 1.0)

func _setup_battle_sky_ibl() -> void:
	if not ResourceLoader.exists(NORDIC_DAWN_HDRI):
		return
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var mat := PanoramaSkyMaterial.new()
	var hdr: Resource = ResourceLoader.load(NORDIC_DAWN_HDRI)
	if hdr is Texture2D:
		mat.panorama = hdr as Texture2D
		sky.sky_material = mat
		env.sky = sky
		env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
		env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
		_sky_env = WorldEnvironment.new()
		_sky_env.name = "BattleSkyIBL"
		_sky_env.environment = env
		add_child(_sky_env)

func _setup_planar_water() -> void:
	if _river_mat == null or not ResourceLoader.exists(PLANAR_WATER_PATH):
		return
	var pw_scr: Script = ResourceLoader.load(PLANAR_WATER_PATH) as Script
	if pw_scr != null and pw_scr.has_method("attach_to_water"):
		planar_water = pw_scr.call("attach_to_water", self, _river_mat, -0.58, battle_cam) as Node3D

func _build_arena() -> void:
	battle_cam = Camera3D.new(); battle_cam.fov = 44.0; battle_cam.far = 420.0; add_child(battle_cam)
	battle_cam.look_at_from_position(_default_cam_pos, _default_cam_target, Vector3.UP)

	var sun := DirectionalLight3D.new()
	sun.light_color = Color(1.0, 0.824, 0.616); sun.light_energy = 1.68; sun.shadow_enabled = true
	sun.shadow_bias = 0.03; sun.shadow_normal_bias = 1.8; sun.shadow_blur = 1.6
	sun.light_angular_distance = 2.0
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	sun.directional_shadow_max_distance = 74.0; sun.rotation_degrees = Vector3(-32.0, -42.0, 0.0)
	add_child(sun); _battle_sun = sun

	for ls: Array in [[Vector3(0, 3.2, 0), 1.48, 32.0, Color(0.74, 0.84, 0.94)], [Vector3(4.5, 1.8, -6.0), 0.85, 28.0, Color(0.68, 0.78, 0.88)]]:
		var ol := OmniLight3D.new(); ol.position = ls[0] as Vector3; ol.light_energy = float(ls[1]); ol.omni_range = float(ls[2])
		ol.light_color = ls[3] as Color; ol.omni_attenuation = 0.45; add_child(ol)

	var rwall_b := StaticBody3D.new(); rwall_b.name = "RiverExclusionWalls"; rwall_b.collision_layer = 1
	for sx: float in [-30.6, 30.6]:
		var rw := CollisionShape3D.new(); var rb := BoxShape3D.new(); rb.size = Vector3(51.4, 5.0, 17.6)
		rw.shape = rb; rw.position = Vector3(sx, 1.5, 0.0); rwall_b.add_child(rw)
	add_child(rwall_b); _arena_bodies.append(rwall_b); rwall_b.collision_layer = 0

	BiomeBuilder.build_sculpted_gorge_terrain(self, _arena_bodies)
	_grass_mmi = PropsBuilder.build_forest_and_boulders(self)
	PropsBuilder.build_banners_and_barricades(self, _greybridge_nodes)
	_river_mat = BiomeBuilder.build_horizon_and_river(self)
	BiomeBuilder.build_wide_cobbled_arch_bridge(self, _bridge_z_min, _bridge_z_max, _bridge_half_width)
	var bdata: Dictionary = BiomeBuilder.build_bridge_collision_and_navmesh(self, _arena_bodies, _bridge_z_min, _bridge_z_max, _bridge_half_width)
	_nav_region = bdata["nav_region"] as NavigationRegion3D

	for bp: Vector3 in [Vector3(-5.35, 0, 9.2), Vector3(5.35, 0, 9.2), Vector3(-5.35, 0, -9.2), Vector3(5.35, 0, -9.2)]:
		var bg := Vector3(bp.x, BiomeBuilder.gorge_height(bp.x, bp.z), bp.z)
		var bz: Node3D = _load_glb_normalized("watch-brazier-heather", 1.18, 0.05)
		if bz != null: bz.position = bg; add_child(bz)
		add_child(PropsBuilder.make_brazier_flame(bg + Vector3(0.0, 1.88, 0.0)))
		var bl := OmniLight3D.new(); bl.light_color = Color(1.0, 0.58, 0.22); bl.omni_range = 10.5
		bl.position = bg + Vector3(0.0, 2.25, 0.0); add_child(bl); _brazier_lights.append(bl)
	for cp2: Vector3 in [Vector3(-11.5, 0, 10.6), Vector3(11.5, 0, -10.6)]:
		var cn: Node3D = _load_glb_normalized("frontier-cairn", 1.5, 0.10)
		if cn != null: cn.position = Vector3(cp2.x, BiomeBuilder.gorge_height(cp2.x, cp2.z), cp2.z); add_child(cn)

	_eldar_ring = _make_ring(0.72, 0.84, Color(0.88, 0.72, 0.36, 0.85), Vector3(1.0, 0.18, 1.0)); add_child(_eldar_ring)
	_rally_wave = _make_ring(0.90, 1.05, Color(0.92, 0.76, 0.38, 0.85), Vector3.ONE); add_child(_rally_wave)

func _make_ring(inner_r: float, outer_r: float, col: Color, sc: Vector3) -> MeshInstance3D:
	var mi := MeshInstance3D.new(); var t := TorusMesh.new(); t.inner_radius = inner_r; t.outer_radius = outer_r; mi.mesh = t
	var m := StandardMaterial3D.new(); m.albedo_color = col; m.emission_enabled = true; m.emission = col * 1.5
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; mi.material_override = m; mi.scale = sc; mi.visible = false
	return mi

func _collect_battle_particles(n: Node) -> void:
	if n is GPUParticles3D: _battle_particles.append(n as GPUParticles3D)
	for c: Node in n.get_children(): _collect_battle_particles(c)

func _set_battle_particles_emitting(on: bool) -> void:
	for gp: GPUParticles3D in _battle_particles:
		if is_instance_valid(gp): gp.emitting = on

func apply_graphics_profile(prof: Dictionary) -> void:
	if _battle_sun != null and is_instance_valid(_battle_sun):
		var sh_m: int = int(prof.get("shadow_mode", 1))
		_battle_sun.shadow_enabled = sh_m > 0
		_battle_sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS if sh_m >= 2 else DirectionalLight3D.SHADOW_ORTHOGONAL
		_battle_sun.directional_shadow_max_distance = float(prof.get("shadow_dist", 56.0))
	if _grass_mmi != null and is_instance_valid(_grass_mmi):
		_grass_mmi.visible = bool(prof.get("grass_enabled", true)) and active_biome != BIOME_STEPPE
	if planar_water != null and is_instance_valid(planar_water) and planar_water.has_method("set_quality_mode"):
		planar_water.call("set_quality_mode", int(prof.get("water_reflections", GameSettings.water_reflections)))

func _compute_mesh_aabb(node: Node3D, parent_xf: Transform3D = Transform3D.IDENTITY) -> Dictionary:
	var cur_xf: Transform3D = parent_xf * node.transform
	var found: bool = false; var merged := AABB()
	if node is MeshInstance3D and (node as MeshInstance3D).mesh != null:
		var a: AABB = cur_xf * (node as MeshInstance3D).mesh.get_aabb()
		merged = a; found = true
	for c: Node in node.get_children():
		if c is Node3D:
			var sub: Dictionary = _compute_mesh_aabb(c as Node3D, cur_xf)
			if bool(sub["found"]):
				merged = (sub["aabb"] as AABB) if not found else merged.merge(sub["aabb"] as AABB); found = true
	return {"found": found, "aabb": merged}

func _load_glb_normalized(mid: String, target_span: float, sink_y: float = 0.15) -> Node3D:
	var inst: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/%s.glb" % mid)
	if inst == null: return null
	var wrapper := Node3D.new(); wrapper.add_child(inst)
	var ab: Dictionary = _compute_mesh_aabb(inst)
	if bool(ab["found"]):
		var box: AABB = ab["aabb"] as AABB
		var sc: float = target_span / maxf(0.01, maxf(box.size.x, maxf(box.size.y, box.size.z)))
		inst.scale = Vector3.ONE * sc
		var c: Vector3 = box.position + box.size * 0.5
		inst.position = Vector3(-c.x * sc, -box.position.y * sc - sink_y, -c.z * sc)
	return wrapper

func _river_center_z(wx: float) -> float:
	return BiomeBuilder.river_center_z(wx)

func _gorge_height(x: float, z: float) -> float:
	return BiomeBuilder.gorge_height(x, z)

func _compute_smooth_arch_y(wz: float) -> float:
	return BiomeBuilder.compute_smooth_arch_y(wz, _bridge_z_max)

static func resolve_biome_for_encounter(scenario_id: String, settlement_id: String = "", is_road_ambush: bool = false) -> String:
	var s_low: String = (scenario_id + " " + settlement_id).to_lower()
	if s_low.contains("steppe") or s_low.contains("altai") or s_low.contains("ordo") or s_low.contains("kara") or s_low.contains("khagan") or s_low.contains("plain") or s_low.contains("eastern"):
		return BIOME_STEPPE
	if is_road_ambush or s_low.contains("road") or s_low.contains("raider") or s_low.contains("skirmish") or s_low.contains("forest") or s_low.contains("ambush") or s_low.contains("bandit"):
		return BIOME_FOREST_ROAD
	return BIOME_GREYBRIDGE

static func get_biome_title(biome_id: String) -> String:
	match biome_id:
		BIOME_FOREST_ROAD: return "ALPINE FOREST ROAD — MOUNTAIN AMBUSH"
		BIOME_STEPPE: return "EASTERN STEPPE PLAIN — CAVALRY CHARGE FIELD"
		_: return "GREYBRIDGE CROSSING — HOLD THE STONE ARCH"

static func compute_formation_slot(formation: String, idx: int, count: int, anchor: Vector3, facing_dir: Vector3 = Vector3.FORWARD) -> Vector3:
	var n: int = maxi(1, count); var i: int = clampi(idx, 0, n - 1)
	var fwd: Vector3 = Vector3(facing_dir.x, 0, facing_dir.z).normalized() if Vector3(facing_dir.x, 0, facing_dir.z).length_squared() > 0.001 else Vector3.FORWARD
	var right: Vector3 = Vector3(-fwd.z, 0, fwd.x).normalized()
	match formation:
		"shieldwall":
			var cols: int = maxi(4, int(ceili(float(n) * 0.5)))
			return anchor + right * ((float(i % cols) - float(cols - 1) * 0.5) * 1.05) + fwd * (-float(int(i / cols)) * 1.15)
		"loose":
			var cl: int = maxi(4, int(ceili(sqrt(float(n)) * 1.6)))
			return anchor + right * ((float(i % cl) - float(cl - 1) * 0.5) * 2.45) + fwd * (-float(int(i / cl)) * 2.35)
		"circle":
			return anchor + right * (cos(float(i) * TAU / float(n)) * maxf(2.4, float(n) * 0.34)) + fwd * (sin(float(i) * TAU / float(n)) * maxf(2.4, float(n) * 0.34))
		"wedge":
			var rw: int = 0; var rem: int = i
			while rem >= (rw + 1): rem -= (rw + 1); rw += 1
			return anchor + right * ((float(rem) - float(rw) * 0.5) * 1.85) + fwd * (-float(rw) * 1.90)
		_:
			var cn: int = maxi(5, int(ceili(float(n) * 0.65)))
			return anchor + right * ((float(i % cn) - float(cn - 1) * 0.5) * 1.55) + fwd * (-float(int(i / cn)) * 1.55)

func _apply_biome_visibility(biome_id: String) -> void:
	active_biome = biome_id
	var is_gb: bool = (biome_id == BIOME_GREYBRIDGE)
	var is_fr: bool = (biome_id == BIOME_FOREST_ROAD)
	var is_st: bool = (biome_id == BIOME_STEPPE)
	for gn: Node3D in _greybridge_nodes:
		if is_instance_valid(gn): gn.visible = is_gb
	for ch: Node in get_children():
		if ch is MeshInstance3D or ch is MultiMeshInstance3D:
			var cn: String = ch.name
			if cn == "AlpineHorizonRidge3D": continue
			if cn.contains("Terrain") or cn.contains("Gorge") or cn.contains("River"): (ch as Node3D).visible = is_gb
			elif cn.contains("Forest") or cn.contains("Conifer") or cn.contains("Pine") or cn.contains("Grass"): (ch as Node3D).visible = not is_st
	if _grass_mmi != null: _grass_mmi.visible = not is_st
	for nm_c: String in ["GreybridgeCollision3D", "GorgeTerrainCollider3D", "RiverDeepWaterBarriers3D"]:
		var col_b: StaticBody3D = get_node_or_null(nm_c) as StaticBody3D
		if col_b != null: col_b.collision_layer = 1 if is_gb else 0
	if _forest_biome_root != null: _forest_biome_root.visible = is_fr
	if _forest_collider != null: _forest_collider.collision_layer = 1 if is_fr else 0
	if _steppe_biome_root != null: _steppe_biome_root.visible = is_st
	if _steppe_collider != null: _steppe_collider.collision_layer = 1 if is_st else 0
	if planar_water != null and is_instance_valid(planar_water) and planar_water.has_method("set_quality_mode"):
		planar_water.call("set_quality_mode", GameSettings.water_reflections if is_gb else 0)

func reset_battle_state() -> void:
	Engine.time_scale = 1.0; _slow_mo = false; _hero_direct_mode = false
	_hero_attack_cd = 0.0; _hero_yaw = 0.0; _rally_cd = 0.0; _rally_buff_timer = 0.0
	_brace_timer = 0.0; _volley_timer = 0.0; _hitstop_timer = 0.0; _cam_shake = 0.0
	_qa_closeup_active = false; _player_damage_dealt = 0.0; _player_kills = 0
	current_order = "shieldwall"; selected_group = 0; group_anchors.clear()
	if _move_flag_node != null: _move_flag_node.visible = false
	_clear_active_bolts()
	if projectile_pool != null: projectile_pool.clear_all()
	if hit_feel != null: hit_feel.reset_director()
	if track_pool != null: track_pool.clear_all()
	morale_fsm.reset(0, 0, 88.0, 76.0); commander_ai.reset()
	_cam_target = _default_cam_target; _cam_yaw = 0.72; _cam_pitch = -0.46; _cam_dist = 29.0
	_clear_units()

func _clear_active_bolts() -> void:
	for b: Dictionary in _active_bolts:
		var mn: Node = b.get("node") as Node
		if mn != null and is_instance_valid(mn): mn.queue_free()
	_active_bolts.clear()

func start_battle(enemy_name: String, biome_id: String = BIOME_GREYBRIDGE) -> void:
	enemy_label = enemy_name
	reset_battle_state(); _set_arena_collision_enabled(true); _apply_biome_visibility(biome_id)
	_set_battle_particles_emitting(true); active = true; visible = true
	_update_battle_camera(1.0); battle_cam.make_current()
	AudioManager.play_mood("war"); AudioManager.play_sfx("war-horn")
	var sp_res: Dictionary = UnitSpawner.spawn_battle_forces(self, biome_id, biome_id != BIOME_GREYBRIDGE)
	_starting_enemy_count = int(sp_res.get("starting_enemy_count", 10))

func sample_walkable_height(wx: float, wz: float) -> float:
	if active_biome != BIOME_GREYBRIDGE: return 0.02
	if absf(wx) <= _bridge_half_width + 0.35:
		var az: float = absf(wz)
		if az <= _bridge_z_max: return _sample_bridge_deck_y(wz)
		if az <= _bridge_z_max + 1.25:
			return lerpf(_sample_bridge_deck_y(signf(wz) * _bridge_z_max), _gorge_height(wx, wz), clampf((az - _bridge_z_max) / 1.25, 0.0, 1.0))
	return _gorge_height(wx, wz)

func _sample_bridge_deck_y(wz: float) -> float:
	if _bridge_deck_profile.is_empty(): return lerpf(0.05, 1.42, clampf(1.0 - absf(wz) / maxf(1.0, _bridge_z_max), 0.0, 1.0))
	var f_idx: float = clampf((wz - _bridge_z_min) / maxf(0.1, _bridge_z_max - _bridge_z_min), 0.0, 1.0) * float(_bridge_deck_profile.size() - 1)
	var i0: int = clampi(int(floorf(f_idx)), 0, _bridge_deck_profile.size() - 1)
	return lerpf(_bridge_deck_profile[i0], _bridge_deck_profile[mini(i0 + 1, _bridge_deck_profile.size() - 1)], f_idx - float(i0))

func _spawn_soldier(data: UnitData, pos: Vector3, idx: int) -> RiggedSoldier:
	var s := RiggedSoldier.new(); s.name = "Unit_%s_%d" % [data.unit_id, idx]
	s.position = Vector3(pos.x, sample_walkable_height(pos.x, pos.z), pos.z)
	add_child(s); s.configure(data, idx, Callable(self, "sample_walkable_height")); s.snap_to_walkable_surface()
	soldiers.append(s); return s

func _clear_units() -> void:
	eldar_soldier = null
	if _eldar_ring != null: _eldar_ring.visible = false
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s):
			if s.rig != null: s.rig.clear_dropped_weapons()
			s.queue_free()
	soldiers.clear()
	for ch: Node in get_children():
		if ch.name.begins_with("DroppedRightWeapon") or ch.name.begins_with("DroppedLeftShield"): ch.queue_free()
	if token_manager != null: token_manager.clear_all()
	if vfx_pool != null: vfx_pool.reset_pool()

func end_battle_and_hide() -> void:
	Engine.time_scale = 1.0; _slow_mo = false; active = false; visible = false
	if player_eldar != null:
		if mortuus != null and mortuus.is_mounted(): mortuus.dismount_rider()
		player_eldar.active_control = false; player_eldar.visible = false
		player_eldar.set_keep_mouse_captured(false); player_eldar.set_combat_mode(false)
	if mortuus != null: mortuus.visible = false
	if planar_water != null and is_instance_valid(planar_water) and planar_water.has_method("set_quality_mode"):
		planar_water.call("set_quality_mode", 0)
	_clear_active_bolts(); _set_battle_particles_emitting(false); _set_arena_collision_enabled(false); _clear_units()

func set_hero_direct_mode(on: bool) -> void:
	if player_eldar == null: return
	if on and (eldar_soldier == null or not is_instance_valid(eldar_soldier) or eldar_soldier.is_dead): on = false
	_hero_direct_mode = on
	if _hero_direct_mode:
		if eldar_soldier != null and is_instance_valid(eldar_soldier):
			player_eldar.global_position = eldar_soldier.global_position + Vector3(0.0, 0.04, 0.0)
			player_eldar.combat_state.hp = eldar_soldier.hp; eldar_soldier.visible = false
		player_eldar.visible = true; player_eldar.active_control = true
		player_eldar.set_keep_mouse_captured(true); player_eldar.camera.make_current()
	else:
		if eldar_soldier != null and is_instance_valid(eldar_soldier):
			eldar_soldier.visible = true
			if not eldar_soldier.is_dead:
				eldar_soldier.global_position = player_eldar.global_position; eldar_soldier.snap_to_walkable_surface()
		player_eldar.active_control = false; player_eldar.visible = false
		player_eldar.set_keep_mouse_captured(false); battle_cam.make_current()

func _intercept_eldar_damage(amount: float, attacker_pos: Vector3) -> Dictionary:
	return CombatLoop.intercept_eldar_damage(self, amount, attacker_pos)
func _on_player_eldar_swing_tick(blade_base: Vector3, blade_tip: Vector3, _attack_dir: int, dmg: float) -> void:
	CombatLoop.handle_eldar_swing(self, blade_base, blade_tip, dmg)
	var tree: SceneTree = get_tree()
	if tree != null:
		tree.call_group("cinematic_post_fx", "trigger_melee_blur", 0.58, Vector2(1.0, 0.0))
func _on_player_eldar_bash(origin: Vector3, fwd: Vector3) -> void:
	CombatLoop.handle_eldar_bash(self, origin, fwd)
func _step_active_bolts(delta: float) -> void:
	CombatLoop.step_active_bolts(self, delta)

func trigger_sovereign_rally() -> void:
	if not active or _rally_cd > 0.0 or eldar_soldier == null or not is_instance_valid(eldar_soldier) or eldar_soldier.is_dead: return
	_rally_cd = 12.0; _rally_buff_timer = 8.0; _rally_wave_t = 0.01; _cam_shake = 0.22 * GameSettings.camera_shake_scale
	if _rally_wave != null: _rally_wave.position = eldar_soldier.global_position + Vector3(0, 0.35, 0); _rally_wave.visible = true
	AudioManager.play_sfx("war-horn")
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead and s.unit_data != null and s.unit_data.friendly: s.apply_rally_boost(28.0, 40.0)

func trigger_shieldwall_brace() -> void:
	if not active: return
	current_order = "shieldwall"; _brace_timer = 6.0; formation_ctrl.set_braced_posture(1, true)
	_cam_shake = 0.14 * GameSettings.camera_shake_scale; AudioManager.play_sfx("sword-draw")
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead and s.unit_data != null and s.unit_data.friendly:
			s.hp = minf(s.max_hp, s.hp + 14.0)
			if s.rig != null: s.rig.play_anim(WeaponSocketRig.ANIM_BLOCK, true)

func trigger_fire_volley() -> void:
	if not active: return
	_cam_shake = 0.18 * GameSettings.camera_shake_scale; AudioManager.play_sfx("crossbow-volley")
	var enemies: Array[RiggedSoldier] = []
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead and s.unit_data != null and not s.unit_data.friendly: enemies.append(s)
	for i: int in range(mini(5, enemies.size())):
		var tgt: RiggedSoldier = enemies[i]
		vfx_pool.spawn_bolt(Vector3(6.5 + float(i) * 0.9, 1.85, 12.2), tgt.global_position + Vector3(0, 1.15, 0), func() -> void:
			if is_instance_valid(tgt): tgt.apply_damage(14.0, WeaponData.DamageType.IMPACT, vfx_pool, true))

func toggle_tactical_slow_mo() -> void:
	if not active: return
	_slow_mo = not _slow_mo; Engine.time_scale = 0.28 if _slow_mo else 1.0

func toggle_hero_direct_mode() -> void:
	if not active or eldar_soldier == null or not is_instance_valid(eldar_soldier) or eldar_soldier.is_dead: return
	set_hero_direct_mode(not _hero_direct_mode); AudioManager.play_sfx("sword-draw")

func issue_order(order_id: String) -> void:
	if order_id == "rally": trigger_sovereign_rally(); return
	if order_id == "brace": trigger_shieldwall_brace(); return
	if order_id == "fire_volley": trigger_fire_volley(); return
	if order_id == "slow_mo": toggle_tactical_slow_mo(); return
	if order_id == "hero_mode": toggle_hero_direct_mode(); return
	if order_id == "summon_mount": summon_mortuus_to_flank(); return
	if order_id.begins_with("group_"): selected_group = clampi(int(order_id.trim_prefix("group_")), 0, 4); return
	if order_id.begins_with("fmt_"): set_group_formation(order_id.trim_prefix("fmt_"), selected_group); return
	if order_id == "move_flag": issue_move_to_flag(_compute_move_flag_target(), selected_group); return
	if order_id == "follow" and player_eldar != null: issue_move_to_flag(player_eldar.global_position, selected_group); return
	current_order = order_id; formation_ctrl.set_order(selected_group, order_id)
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead and (selected_group == 0 or s.group_id == selected_group):
			s.formation_anchor = Vector3.INF; s.force_repath()
	if order_id == "charge": AudioManager.play_sfx("war-horn")
	elif order_id == "volley": _trigger_manual_volley(); AudioManager.play_sfx("crossbow-volley")

func _compute_move_flag_target() -> Vector3:
	var cam: Camera3D = player_eldar.camera if (_hero_direct_mode and player_eldar != null and player_eldar.camera != null) else battle_cam
	if cam != null:
		var fwd: Vector3 = Vector3(-cam.global_transform.basis.z.x, 0, -cam.global_transform.basis.z.z).normalized()
		var base_p: Vector3 = player_eldar.global_position if (_hero_direct_mode and player_eldar != null) else _cam_target
		var tgt: Vector3 = base_p + fwd * 8.0
		return Vector3(clampf(tgt.x, -30, 30), sample_walkable_height(clampf(tgt.x, -30, 30), clampf(tgt.z, -24, 24)), clampf(tgt.z, -24, 24))
	return Vector3(0.0, sample_walkable_height(0.0, 4.0), 4.0)

func issue_move_to_flag(world_pos: Vector3, grp: int = 0) -> void:
	var clamped := Vector3(clampf(world_pos.x, -32, 32), sample_walkable_height(world_pos.x, world_pos.z), clampf(world_pos.z, -24, 24))
	group_anchors[grp] = clamped
	if _move_flag_node != null: _move_flag_node.position = clamped; _move_flag_node.visible = true
	var fmt: String = str(group_formations.get(grp, "line"))
	var members: Array[RiggedSoldier] = []
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead and s.unit_data != null and s.unit_data.friendly and (grp == 0 or s.group_id == grp):
			members.append(s)
	for i: int in range(members.size()):
		members[i].formation_mode = fmt
		members[i].formation_anchor = compute_formation_slot(fmt, i, members.size(), clamped, Vector3.FORWARD)
		members[i].force_repath()
	combat_callout.emit("MOVE TO FLAG · %s" % fmt.to_upper(), UITokens.BRASS_BRIGHT)

func set_group_formation(fmt: String, grp: int = 0) -> void:
	group_formations[grp] = fmt; formation_ctrl.set_formation(grp, fmt)
	var anc: Vector3 = group_anchors[grp] as Vector3 if group_anchors.has(grp) else (player_eldar.global_position if (player_eldar != null and _hero_direct_mode) else Vector3(0, 0, 6))
	issue_move_to_flag(anc, grp)

func summon_mortuus_to_flank() -> bool:
	if mortuus == null or not is_instance_valid(mortuus) or mortuus.is_dead or player_eldar == null: return false
	if mortuus.is_mounted(): return true
	var bp: Vector3 = player_eldar.global_position if _hero_direct_mode else (eldar_soldier.global_position if eldar_soldier != null else Vector3(0, 0, 13.8))
	var fl: float = 1.0 if bp.x >= 0.0 else -1.0
	var tx: float = clampf(bp.x + fl * 2.2, -24, 24); var tz: float = clampf(bp.z + 0.8, -22, 22)
	mortuus.reset_mount(Vector3(tx, sample_walkable_height(tx, tz) + 0.05, tz), player_eldar._yaw if _hero_direct_mode else 0.0)
	mortuus.visible = true; AudioManager.play_sfx("war-horn"); return true

func toggle_mount_mortuus() -> bool:
	if mortuus == null or not is_instance_valid(mortuus) or mortuus.is_dead or player_eldar == null or not _hero_direct_mode: return false
	if mortuus.is_mounted():
		mortuus.dismount_rider(); combat_callout.emit("DISMOUNTED MORTUUS", UITokens.IVORY); return false
	if player_eldar.global_position.distance_to(mortuus.global_position) <= 4.8 and mortuus.mount_rider(player_eldar):
		combat_callout.emit("MOUNTED MORTUUS · W/S GAITS · [X] COUCH LANCE", UITokens.BRASS_BRIGHT); return true
	return false

func _on_mortuus_trample(origin: Vector3, spd: float) -> void:
	if not active: return
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead and s.unit_data != null and not s.unit_data.friendly and s.global_position.distance_to(origin) <= 1.75:
			var pre: float = s.hp; s.last_attacker_name = "Mortuus Charge"
			s.apply_damage(16.0 + spd * 1.4, WeaponData.DamageType.IMPACT, vfx_pool, true, origin)
			_player_damage_dealt += maxf(0.0, pre - s.hp)
			if s.is_dead: _player_kills += 1; morale_fsm.apply_casualty(false, true, true, false)

func _on_mortuus_couched_lance(tip_pos: Vector3, dmg: float) -> void:
	if not active: return
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead and s.unit_data != null and not s.unit_data.friendly and (s.global_position + Vector3(0, 1.15, 0)).distance_to(tip_pos) <= 1.65:
			var pre: float = s.hp; s.last_attacker_name = "Eldar Couched Lance"
			s.apply_damage(dmg, WeaponData.DamageType.ARMOR_PIERCING, vfx_pool, true, mortuus.global_position)
			_player_damage_dealt += maxf(0.0, pre - s.hp)
			if s.is_dead: _player_kills += 1; morale_fsm.apply_casualty(false, true, true, false)
			_hitstop_timer = hit_feel.trigger_hitstop(0.95) if hit_feel != null else 0.045
			if mortuus != null: mortuus.notify_lance_hit_shatter()
			DestructibleFortification.trigger_phantom_punch(self, 0.68, "couched_lance")
			AudioManager.play_sfx("sword-draw"); combat_callout.emit("COUCHED LANCE STRIKE! (%d)" % int(dmg), Color(1, 0.88, 0.42))
			break

func _on_player_bolt_fired(origin: Vector3, vel: Vector3, dmg: float) -> void:
	var bolt := MeshInstance3D.new(); var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	DestructibleFortification.append_beveled_block(st, Vector3(0.032, 0.52, 0.032), Transform3D.IDENTITY, 0.55)
	st.generate_normals(); bolt.mesh = st.commit()
	var bmat := StandardMaterial3D.new(); bmat.albedo_color = Color(0.24, 0.19, 0.14); bmat.metallic = 0.35; bmat.roughness = 0.55
	bolt.material_override = bmat; bolt.position = origin; add_child(bolt)
	_active_bolts.append({"node": bolt, "pos": origin, "vel": vel, "dmg": dmg, "life": 3.5, "stuck": false})

func _trigger_manual_volley() -> void:
	var enemies: Array[RiggedSoldier] = []
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead and s.unit_data != null and not s.unit_data.friendly: enemies.append(s)
	if enemies.is_empty(): return
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead and s.unit_data != null and s.unit_data.friendly and s.unit_data.primary_weapon_id == "wpn_heavy_crossbow":
			var tgt: RiggedSoldier = enemies[randi() % enemies.size()]
			vfx_pool.spawn_bolt(s.global_position + Vector3(0, 1.45, 0), tgt.global_position + Vector3(0, 1.15, 0), func() -> void:
				if is_instance_valid(tgt): tgt.apply_damage(12.0 if _rally_buff_timer > 0.0 else 9.0, WeaponData.DamageType.ARMOR_PIERCING, vfx_pool, false))

func _unhandled_input(event: InputEvent) -> void:
	if not active or not visible: return
	if event is InputEventKey and event.pressed and not event.echo:
		var kc: int = (event as InputEventKey).keycode
		if kc == KEY_TAB: toggle_hero_direct_mode(); get_viewport().set_input_as_handled()
		elif kc == KEY_Q: trigger_sovereign_rally()
		elif kc == KEY_T: trigger_shieldwall_brace()
		elif kc == KEY_G: trigger_fire_volley()
		elif kc == KEY_H: summon_mortuus_to_flank()
		elif kc == KEY_F1: issue_order("hold")
		elif kc == KEY_F2: issue_order("shieldwall")
		elif kc == KEY_F3: issue_order("charge")
		elif kc == KEY_F4: issue_order("volley")
		elif kc >= KEY_0 and kc <= KEY_4:
			issue_order("group_%d" % (kc - KEY_0))
			if command_wheel != null: command_wheel.select_squad(kc - KEY_0)
	elif not _hero_direct_mode:
		if event is InputEventMouseButton:
			var mb: InputEventMouseButton = event as InputEventMouseButton
			if mb.button_index == MOUSE_BUTTON_RIGHT: _dragging_orbit = mb.pressed
			elif mb.button_index == MOUSE_BUTTON_WHEEL_UP and mb.pressed: _cam_dist = clampf(_cam_dist - 2.4, 14.0, 52.0)
			elif mb.button_index == MOUSE_BUTTON_WHEEL_DOWN and mb.pressed: _cam_dist = clampf(_cam_dist + 2.4, 14.0, 52.0)
		elif event is InputEventMouseMotion and _dragging_orbit:
			var mm: InputEventMouseMotion = event as InputEventMouseMotion
			_cam_yaw -= mm.relative.x * 0.0055; _cam_pitch = clampf(_cam_pitch - mm.relative.y * 0.0045, -1.15, -0.22)

func _update_battle_camera(delta: float) -> void:
	if battle_cam == null: return
	var k: float = 1.0 - exp(-10.0 * delta)
	_cam_shake = maxf(0.0, _cam_shake - delta * 1.4)
	var offset := Vector3(cos(_cam_yaw) * cos(_cam_pitch), -sin(_cam_pitch), sin(_cam_yaw) * cos(_cam_pitch)) * _cam_dist
	var shake := Vector3(randf_range(-1, 1), randf_range(-1, 1), 0) * (_cam_shake * 0.45) if _cam_shake > 0.01 else Vector3.ZERO
	battle_cam.global_position = battle_cam.global_position.lerp(_cam_target + offset + shake, k)
	battle_cam.look_at(_cam_target, Vector3.UP)

func _physics_process(delta: float) -> void:
	if not visible: return
	var t: float = Time.get_ticks_msec() * 0.001
	for i: int in range(_brazier_lights.size()):
		_brazier_lights[i].light_energy = clampf(1.0 + sin(t * 7.2 + float(i) * 1.5) * 0.10, 0.85, 1.15)
	if not _qa_closeup_active: _update_battle_camera(delta)
	if planar_water != null and is_instance_valid(planar_water) and planar_water.has_method("update_reflection"):
		var ref_cam: Camera3D = player_eldar.camera if (_hero_direct_mode and player_eldar != null and player_eldar.camera != null) else battle_cam
		planar_water.call("update_reflection", ref_cam)
	if track_pool != null: track_pool.step_fade(delta)
	if not active: return
	_rally_cd = maxf(0.0, _rally_cd - delta); _rally_buff_timer = maxf(0.0, _rally_buff_timer - delta); _brace_timer = maxf(0.0, _brace_timer - delta)
	_hero_attack_cd = maxf(0.0, _hero_attack_cd - delta)
	if _rally_wave != null and _rally_wave.visible:
		_rally_wave_t += delta * 2.4; var sc: float = 1.0 + _rally_wave_t * 12.0; _rally_wave.scale = Vector3(sc, 0.18, sc)
		if _rally_wave_t >= 1.0: _rally_wave.visible = false
	if _eldar_ring != null and eldar_soldier != null and is_instance_valid(eldar_soldier) and not eldar_soldier.is_dead:
		_eldar_ring.visible = not _hero_direct_mode
		if _eldar_ring.visible: _eldar_ring.position = eldar_soldier.global_position + Vector3(0, 0.08, 0); _eldar_ring.rotation.y = t * 0.8
	_volley_timer += delta
	if _volley_timer >= (2.8 if _rally_buff_timer > 0.0 else 3.8): _volley_timer = 0.0; _trigger_manual_volley()
	if _hitstop_timer > 0.0: _hitstop_timer = maxf(0.0, _hitstop_timer - delta); return
	var tree_fx: SceneTree = get_tree()
	if tree_fx != null:
		var spd_mps: float = (mortuus.current_speed if (mortuus != null and mortuus.is_mounted()) else Vector2(player_eldar.velocity.x, player_eldar.velocity.z).length()) if (_hero_direct_mode and player_eldar != null) else 0.0
		tree_fx.call_group("cinematic_post_fx", "set_velocity_mps", spd_mps)
	if _hero_direct_mode and player_eldar != null and track_pool != null and (mortuus == null or not mortuus.is_mounted()):
		_boot_stamp_cd = maxf(0.0, _boot_stamp_cd - delta)
		if Vector2(player_eldar.velocity.x, player_eldar.velocity.z).length() > 1.4 and _boot_stamp_cd <= 0.0:
			_boot_stamp_cd = 0.34; _boot_left = not _boot_left
			track_pool.stamp_boot(player_eldar.global_position, -Basis(Vector3.UP, player_eldar._yaw).z, _boot_left, "snow" if active_biome == BIOME_GREYBRIDGE else "mud")
	_step_active_bolts(delta)

	var alive_f: int = 0; var alive_e: int = 0; var f_c := Vector3.ZERO; var e_c := Vector3.ZERO
	var pf: int = Engine.get_physics_frames()
	for s: RiggedSoldier in soldiers:
		if not is_instance_valid(s): continue
		if not (_hero_direct_mode and s == eldar_soldier):
			var far: bool = battle_cam != null and s.global_position.distance_squared_to(battle_cam.global_position) > 900.0
			if not far or (pf % 2 == s.unit_index % 2):
				var wd: Dictionary = commander_ai.step_anti_freeze_watchdog(delta * (2.0 if far else 1.0), s.unit_index, s.global_position, not s.is_dead, false, Vector3.ZERO)
				if bool(wd["stalled"]): s.force_repath()
				s.step_ai(delta * (2.0 if far else 1.0), soldiers, current_order, token_manager, vfx_pool)
		if not s.is_dead and s.unit_data != null:
			if s.unit_data.friendly: alive_f += 1; f_c += s.global_position
			else: alive_e += 1; e_c += s.global_position
	if alive_f > 0 and alive_e > 0 and pf % 20 == 0:
		commander_ai.evaluate_battlefield(active_biome == BIOME_GREYBRIDGE, morale_fsm.friendly_morale, morale_fsm.enemy_morale, f_c / float(alive_f), e_c / float(alive_e), alive_e, _starting_enemy_count)
	if vat_crowd != null and vat_crowd.has_method("step_crowd") and (pf % 3 == 0):
		vat_crowd.call("step_crowd", delta * 3.0, Callable(self, "sample_walkable_height"))
	if alive_e == 0 or alive_f == 0: CombatLoop.finalize_battle(self, alive_e)

func count_stranded_south_infantry() -> int:
	var n: int = 0
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead and s.unit_data != null and s.unit_data.friendly and s != eldar_soldier and s.global_position.z > 4.5: n += 1
	return n
func count_underwater_soldiers() -> int:
	var bad: int = 0
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead and absf(s.global_position.z - _river_center_z(s.global_position.x)) < 6.8 and (absf(s.global_position.x) > _bridge_half_width + 0.45 or s.global_position.y < _bridge_deck_min_y - 0.35): bad += 1
	return bad
func get_summary_text() -> String:
	var fa: int = 0; var ea: int = 0
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead and s.unit_data != null:
			if s.unit_data.friendly: fa += 1
			else: ea += 1
	return "Black Banner (%d warriors)  |  %s (%d)  |  Order: %s" % [fa, enemy_label, ea, current_order.to_upper()]
func verify_hillside_terrain_grounding() -> float:
	if not is_inside_tree(): return 999.0
	var sp: PhysicsDirectSpaceState3D = get_world_3d().direct_space_state; var mx: float = 0.0
	for pt: Vector2 in [Vector2(-10, 14), Vector2(10, 14), Vector2(-16, 18), Vector2(14, 16), Vector2(0, 11.5)]:
		var vy: float = _gorge_height(pt.x, pt.y)
		var hit: Dictionary = sp.intersect_ray(PhysicsRayQueryParameters3D.create(Vector3(pt.x, vy + 10, pt.y), Vector3(pt.x, vy - 10, pt.y), 1))
		if hit.is_empty(): return 999.0
		mx = maxf(mx, absf((hit["position"] as Vector3).y - vy))
	return mx
func trigger_qa_hero_swing_on_bridge() -> bool:
	if player_eldar == null: return false
	set_hero_direct_mode(true); player_eldar.combat_state.begin_chamber(DirectionalCombatState.AttackDir.OVERHEAD)
	player_eldar.combat_state.phase_time = DirectionalCombatState.CHAMBER_MIN_TIME + 0.05; player_eldar.combat_state.release_swing()
	return player_eldar.combat_state.phase == DirectionalCombatState.CombatPhase.ACTIVE
func focus_socket_qa_camera() -> void:
	if eldar_soldier == null or not is_instance_valid(eldar_soldier): return
	active = false; _qa_closeup_active = true; eldar_soldier.position = Vector3(-4.5, 0, 11.5); eldar_soldier.rotation_degrees = Vector3(0, 25, 0)
	if eldar_soldier.rig != null: eldar_soldier.rig.set_stance_mode(&"sovereign_ready")
	battle_cam.look_at_from_position(eldar_soldier.global_position + Vector3(1.65, 1.32, 2.55), eldar_soldier.global_position + Vector3(0, 0.98, 0), Vector3.UP)
	battle_cam.make_current()
func restore_tactical_camera() -> void:
	_qa_closeup_active = false; _cam_target = _default_cam_target; _cam_yaw = 0.72; _cam_pitch = -0.46; _cam_dist = 29.0
	_update_battle_camera(1.0); battle_cam.make_current()
func get_max_socket_grip_error() -> float:
	var w: float = 0.0
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and s.rig != null:
			if s.rig.equipped_right != null: w = maxf(w, s.rig.measure_hand_to_weapon_distance("right"))
			if s.rig.equipped_left != null: w = maxf(w, s.rig.measure_hand_to_weapon_distance("left"))
	return w
func get_max_corpse_float_error() -> float:
	var w: float = 0.0
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and s.is_dead: w = maxf(w, s.get_corpse_float_error())
	return w
func get_max_crossbow_arm_angle_deg() -> float:
	var w: float = 0.0
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead and s.unit_data != null and s.unit_data.primary_weapon_id == "wpn_heavy_crossbow" and s.rig != null:
			w = maxf(w, s.rig.get_upper_arm_angle_from_vertical_deg())
	return w
func is_horizon_ridge_textured_pbr() -> bool:
	var r: MeshInstance3D = get_node_or_null("AlpineHorizonRidge3D") as MeshInstance3D
	return r != null and r.material_override is StandardMaterial3D and (r.material_override as StandardMaterial3D).albedo_texture != null
func verify_hero_passthrough_to_bridge_crest() -> bool:
	if player_eldar == null or not is_instance_valid(player_eldar): return false
	set_hero_direct_mode(true)
	player_eldar.global_position = Vector3(0, sample_walkable_height(0, 6) + 0.04, 6)
	for _s: int in range(80): player_eldar.velocity = Vector3(0, -1.5, -6.2); player_eldar.move_and_slide()
	return player_eldar.collision_mask == 1 and player_eldar.global_position.z <= 1.0
func are_all_braziers_lit() -> bool:
	var c: int = 0
	for gp: GPUParticles3D in _battle_particles:
		if is_instance_valid(gp) and gp.emitting: c += 1
	return c >= 4
func verify_mounted_and_crossbow_qa() -> Dictionary:
	if player_eldar == null or mortuus == null: return {"ok": false}
	set_hero_direct_mode(true); player_eldar.global_position = mortuus.global_position + Vector3(-1.2, 0, 0)
	var m_ok: bool = toggle_mount_mortuus(); mortuus.current_gait = MountController3D.Gait.GALLOP; mortuus.current_speed = 13.0
	var c_ok: bool = mortuus.toggle_couched_lance()
	var d_ok: bool = not toggle_mount_mortuus()
	return {"ok": m_ok and c_ok and d_ok, "mounted": m_ok, "couched": c_ok, "dismounted": d_ok}
