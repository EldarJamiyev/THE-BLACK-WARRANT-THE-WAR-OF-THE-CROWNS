extends Node3D
## Duel3D — Playable 1v1 tactical Honor Duel Arena (Blackthorne Courtyard / Alpine Ring).
## Supports Cedric Ravenshield training spars (zero casualties) and Campaign Raider Champion Honor Duels.

signal duel_finished(victory: bool, stats: Dictionary)
signal combat_callout(msg: String, col: Color)

const RING_RADIUS: float = 10.6
const HITSTOP_DURATION: float = 0.035
const ATMOSPHERIC_SNOW_PATH: String = "res://src/visuals/atmospheric_snow_system.gd"

var active: bool = false
var eldar: EldarController = null
var opp_rig: WeaponSocketRig = null
var opp_root: Node3D = null
var opp_combat: DirectionalCombatState = DirectionalCombatState.new()
var duel_ai: DuelTacticalAI = DuelTacticalAI.new()
var hit_feel: HitFeelDirector = null
var vfx_pool: VfxPool = null
var atmospheric_snow: Node3D = null

var _active_forged_weapon: Dictionary = {}
var _duel_spec: Dictionary = {}
var _arena_bodies: Array[StaticBody3D] = []
var _brazier_lights: Array[OmniLight3D] = []
var _brazier_flames: Array[GPUParticles3D] = []
var _spectators: Array[Node3D] = []
var _hitstop_timer: float = 0.0
var _ai_decision_timer: float = 0.0
var _ai_chamber_hold: float = 0.46
var _ai_strafe_sign: float = 1.0
var _ai_block_timer: float = 0.0
var _ai_feint_cd: float = 0.0
var _cheer_timer: float = 0.0

var _stat_hits_landed: int = 0
var _stat_perfect_parries: int = 0
var _stat_guard_breaks: int = 0
var _stat_damage_dealt: float = 0.0
var _duel_ended: bool = false
var _end_delay: float = 0.0
var _duel_victory: bool = false

func _ready() -> void:
	visible = false
	_build_duel_arena()
	_spawn_duelists()
	vfx_pool = VfxPool.new()
	vfx_pool.name = "DuelVfxPool"
	add_child(vfx_pool)
	hit_feel = HitFeelDirector.new()
	hit_feel.name = "DuelHitFeelDirector"
	add_child(hit_feel)
	if ResourceLoader.exists(ATMOSPHERIC_SNOW_PATH):
		var sn_scr: Script = ResourceLoader.load(ATMOSPHERIC_SNOW_PATH) as Script
		if sn_scr != null:
			atmospheric_snow = sn_scr.new() as Node3D
			if atmospheric_snow != null:
				atmospheric_snow.name = "DuelAtmosphericSnow"
				add_child(atmospheric_snow)
				if atmospheric_snow.has_method("configure_for_season"):
					atmospheric_snow.call("configure_for_season", "winter", 0.7)
	_set_arena_collision_enabled(false)

func _exit_tree() -> void:
	if atmospheric_snow != null and is_instance_valid(atmospheric_snow) and atmospheric_snow.has_method("shutdown"):
		atmospheric_snow.call("shutdown")

func _append_beveled_block(st: SurfaceTool, size: Vector3, xf: Transform3D) -> void:
	var hx: float = size.x * 0.5
	var hy: float = size.y * 0.5
	var hz: float = size.z * 0.5
	var c: Array[Vector3] = [
		xf * Vector3(-hx, -hy, -hz), xf * Vector3(hx, -hy, -hz),
		xf * Vector3(hx, -hy, hz), xf * Vector3(-hx, -hy, hz),
		xf * Vector3(-hx, hy, -hz), xf * Vector3(hx, hy, -hz),
		xf * Vector3(hx, hy, hz), xf * Vector3(-hx, hy, hz)
	]
	var quads: Array = [
		[4, 5, 6, 7], [3, 2, 1, 0],
		[0, 1, 5, 4], [2, 3, 7, 6],
		[3, 0, 4, 7], [1, 2, 6, 5]
	]
	for q: Array in quads:
		var v0: Vector3 = c[int(q[0])]
		var v1: Vector3 = c[int(q[1])]
		var v2: Vector3 = c[int(q[2])]
		var v3: Vector3 = c[int(q[3])]
		st.set_uv(Vector2(0.0, 0.0)); st.add_vertex(v0)
		st.set_uv(Vector2(1.0, 0.0)); st.add_vertex(v1)
		st.set_uv(Vector2(1.0, 1.0)); st.add_vertex(v2)
		st.set_uv(Vector2(0.0, 0.0)); st.add_vertex(v0)
		st.set_uv(Vector2(1.0, 1.0)); st.add_vertex(v2)
		st.set_uv(Vector2(0.0, 1.0)); st.add_vertex(v3)

func _append_stone_drum(st: SurfaceTool, r_top: float, r_bot: float, height: float, segs: int, center: Vector3, cap_ends: bool = true) -> void:
	var hy: float = height * 0.5
	for i: int in range(segs):
		var a0: float = float(i) * TAU / float(segs)
		var a1: float = float(i + 1) * TAU / float(segs)
		var p0t := center + Vector3(cos(a0) * r_top, hy, sin(a0) * r_top)
		var p1t := center + Vector3(cos(a1) * r_top, hy, sin(a1) * r_top)
		var p1b := center + Vector3(cos(a1) * r_bot, -hy, sin(a1) * r_bot)
		var p0b := center + Vector3(cos(a0) * r_bot, -hy, sin(a0) * r_bot)
		var u0: float = float(i) / float(segs)
		var u1: float = float(i + 1) / float(segs)
		st.set_uv(Vector2(u0, 0.0)); st.add_vertex(p0t)
		st.set_uv(Vector2(u1, 0.0)); st.add_vertex(p1t)
		st.set_uv(Vector2(u1, 1.0)); st.add_vertex(p1b)
		st.set_uv(Vector2(u0, 0.0)); st.add_vertex(p0t)
		st.set_uv(Vector2(u1, 1.0)); st.add_vertex(p1b)
		st.set_uv(Vector2(u0, 1.0)); st.add_vertex(p0b)
		if cap_ends:
			st.set_uv(Vector2(0.5, 0.5)); st.add_vertex(center + Vector3(0.0, hy, 0.0))
			st.set_uv(Vector2(u1, 0.0)); st.add_vertex(p1t)
			st.set_uv(Vector2(u0, 0.0)); st.add_vertex(p0t)
			st.set_uv(Vector2(0.5, 0.5)); st.add_vertex(center + Vector3(0.0, -hy, 0.0))
			st.set_uv(Vector2(u0, 1.0)); st.add_vertex(p0b)
			st.set_uv(Vector2(u1, 1.0)); st.add_vertex(p1b)

func _build_masonry_slab_mesh(size: Vector3) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	_append_beveled_block(st, size, Transform3D.IDENTITY)
	st.generate_normals()
	return st.commit()

func _build_duel_arena() -> void:
	# Warm sunlit northern courtyard directional light (-46 deg elevation clears the 5.6m curtain walls!) + skylight bounce fill
	var sun := DirectionalLight3D.new()
	sun.light_color = Color(1.0, 0.88, 0.72)
	sun.light_energy = 2.05
	sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance = 46.0
	sun.shadow_bias = 0.03
	sun.shadow_normal_bias = 1.8
	sun.shadow_blur = 1.60
	sun.light_angular_distance = 2.0
	sun.rotation_degrees = Vector3(-46.0, -35.0, 0.0)
	add_child(sun)

	var courtyard_sky_fill := OmniLight3D.new()
	courtyard_sky_fill.name = "CourtyardSkylightFill"
	courtyard_sky_fill.light_color = Color(0.86, 0.91, 0.98)
	courtyard_sky_fill.light_energy = 1.75
	courtyard_sky_fill.omni_range = 36.0
	courtyard_sky_fill.omni_attenuation = 0.45
	courtyard_sky_fill.shadow_enabled = false
	courtyard_sky_fill.position = Vector3(0.0, 11.5, 0.0)
	add_child(courtyard_sky_fill)

	# Ground collider + packed courtyard earth/slate floor
	var gbody := StaticBody3D.new()
	gbody.name = "DuelFloorCollider"
	gbody.collision_layer = 1
	var gcol := CollisionShape3D.new()
	var gbox := BoxShape3D.new()
	gbox.size = Vector3(64.0, 0.6, 64.0)
	gcol.shape = gbox
	gcol.position = Vector3(0.0, -0.3, 0.0)
	gbody.add_child(gcol)
	add_child(gbody)
	_arena_bodies.append(gbody)

	var outer_floor := MeshInstance3D.new()
	var ofm := PlaneMesh.new()
	ofm.size = Vector2(76.0, 76.0)
	outer_floor.mesh = ofm
	outer_floor.material_override = Vault.make_pbr_material("meadow_grass", Color(0.28, 0.32, 0.24), Vector3(0.16, 0.16, 0.16), true, 0.92)
	outer_floor.position.y = -0.02
	add_child(outer_floor)

	var ring_floor := MeshInstance3D.new()
	var rfm := CylinderMesh.new()
	rfm.top_radius = RING_RADIUS + 0.6
	rfm.bottom_radius = RING_RADIUS + 1.1
	rfm.height = 0.08
	rfm.radial_segments = 48
	ring_floor.mesh = rfm
	# Fine-grained compacted tournament sand & dry earth (high-frequency UV tiling, low-contrast subtle normal)
	var dirt_mat: StandardMaterial3D = Vault.make_pbr_material("wet_mud", Color(0.76, 0.66, 0.50), Vector3(2.4, 2.4, 2.4), true, 0.94, 0.0, 0.24)
	dirt_mat.metallic_specular = 0.03
	ring_floor.material_override = dirt_mat
	ring_floor.position.y = -0.01
	add_child(ring_floor)

	# Carved stone arena kerb + 16 oak fence posts + rope rail + solid circular boundary collider (batched for minimal DC!)
	var stone_mat: StandardMaterial3D = Vault.make_pbr_material("castle_stone", Color(0.58, 0.56, 0.54), Vector3(0.45, 0.45, 0.45), true, 0.88)
	var oak_mat: StandardMaterial3D = Vault.make_pbr_material("dark_oak", Color(0.36, 0.27, 0.19), Vector3(0.8, 0.8, 0.8), true, 0.84)
	var rope_mat := StandardMaterial3D.new()
	rope_mat.albedo_color = Color(0.58, 0.48, 0.34)
	rope_mat.roughness = 0.92

	var kerb := MeshInstance3D.new()
	var km := TorusMesh.new()
	km.inner_radius = RING_RADIUS - 0.12
	km.outer_radius = RING_RADIUS + 0.45
	km.rings = 32
	km.ring_segments = 8
	kerb.mesh = km
	kerb.material_override = stone_mat
	kerb.scale = Vector3(1.0, 0.35, 1.0)
	kerb.position.y = 0.06
	add_child(kerb)

	var fence_body := StaticBody3D.new()
	fence_body.name = "DuelRingBoundary"
	fence_body.collision_layer = 1

	# Clean medieval timber tourney ring rail (oak posts + twin rails — replaces repetitive flea-market stalls!)
	var rail_st := SurfaceTool.new()
	rail_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var segs: int = 16
	for i: int in range(segs):
		var a0: float = float(i) * TAU / float(segs)
		var a1: float = float(i + 1) * TAU / float(segs)
		var mid_a: float = (a0 + a1) * 0.5
		var post_p := Vector3(cos(a0) * (RING_RADIUS + 0.28), 0.58, sin(a0) * (RING_RADIUS + 0.28))
		var post_b := BoxMesh.new()
		post_b.size = Vector3(0.16, 1.16, 0.16)
		rail_st.append_from(post_b, 0, Transform3D(Basis(Vector3.UP, -a0), post_p))
		var seg_chord: float = 2.0 * (RING_RADIUS + 0.28) * sin(PI / float(segs)) + 0.12
		for ry: float in [0.46, 0.96]:
			var bar_b := BoxMesh.new()
			bar_b.size = Vector3(seg_chord, 0.10, 0.09)
			rail_st.append_from(bar_b, 0, Transform3D(Basis(Vector3.UP, -mid_a + PI * 0.5), Vector3(cos(mid_a) * (RING_RADIUS + 0.28), ry, sin(mid_a) * (RING_RADIUS + 0.28))))
		# Boundary box segment
		var wcol := CollisionShape3D.new()
		var wbox := BoxShape3D.new()
		wbox.size = Vector3(4.5, 2.4, 0.45)
		wcol.shape = wbox
		wcol.position = Vector3(cos(mid_a) * (RING_RADIUS + 0.15), 1.2, sin(mid_a) * (RING_RADIUS + 0.15))
		wcol.rotation.y = -mid_a + PI * 0.5
		fence_body.add_child(wcol)
	var rail_mi := MeshInstance3D.new()
	rail_mi.name = "DuelTourneyTimberRail3D"
	rail_mi.mesh = rail_st.commit()
	rail_mi.material_override = oak_mat
	rail_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(rail_mi)
	add_child(fence_body)
	_arena_bodies.append(fence_body)

	# 4 Flickering Artist-Sculpted Courtyard Watch Braziers around the Duel Ring (2 alternating OmniLights for optimal Forward+ perf)
	for b_ang_deg: float in [45.0, 135.0, 225.0, 315.0]:
		var rad: float = deg_to_rad(b_ang_deg)
		var bp := Vector3(cos(rad) * (RING_RADIUS + 1.4), 0.0, sin(rad) * (RING_RADIUS + 1.4))
		var bz: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/watch-brazier-heather.glb")
		if bz != null:
			bz.position = bp
			bz.scale = Vector3.ONE * 0.85
			add_child(bz)
		var fl: GPUParticles3D = _make_courtyard_brazier_flame(bp + Vector3(0.0, 1.08, 0.0))
		add_child(fl)
		_brazier_flames.append(fl)
		if b_ang_deg == 45.0 or b_ang_deg == 225.0:
			var bl := OmniLight3D.new()
			bl.light_color = Color(1.0, 0.60, 0.24)
			bl.light_energy = 1.45
			bl.omni_range = 18.0
			bl.shadow_enabled = false
			bl.position = bp + Vector3(0.0, 1.65, 0.0)
			add_child(bl)
			_brazier_lights.append(bl)

	# Continuous Closed 360-Degree Stone Curtain Wall + Overlapping Cylindrical Corner Turrets + Closed Portcullis Gatehouse (72/72 rays, ZERO void gaps!)
	var wall_r: float = RING_RADIUS + 5.2
	var wall_segs: int = 16
	var dark_wall_mat: StandardMaterial3D = Vault.make_pbr_material("castle_stone", Color(0.56, 0.54, 0.52), Vector3(0.38, 0.38, 0.38), true, 0.90, 0.02, 1.05)
	dark_wall_mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	var iron_gate_mat: StandardMaterial3D = Vault.make_pbr_material("forged_steel", Color(0.24, 0.25, 0.27), Vector3(1.0, 1.0, 1.0), true, 0.48, 0.72)

	var curtain_body := StaticBody3D.new()
	curtain_body.name = "DuelCurtainWallEnclosure3D"
	curtain_body.collision_layer = 1
	var wall_st := SurfaceTool.new()
	wall_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var seg_len_w: float = 2.0 * wall_r * sin(PI / float(wall_segs)) + 1.65
	for wi: int in range(wall_segs):
		var a0: float = float(wi) * TAU / float(wall_segs)
		var a1: float = float(wi + 1) * TAU / float(wall_segs)
		var mid_a: float = (a0 + a1) * 0.5
		var w_rot: float = -mid_a + PI * 0.5
		var w_pos := Vector3(cos(mid_a) * wall_r, 4.4, sin(mid_a) * wall_r)
		# Overlapping solid masonry wall slab (procedural ArrayMesh, double-sided + thick 1.45m) + Layer-1 collider
		_append_beveled_block(wall_st, Vector3(seg_len_w, 8.8, 1.45), Transform3D(Basis(Vector3.UP, w_rot), w_pos))
		# Crenelated battlement merlons atop every curtain segment
		for m_off: float in [-2.2, 0.0, 2.2]:
			var m_local := Basis(Vector3.UP, w_rot) * Vector3(m_off, 4.95, 0.0)
			_append_beveled_block(wall_st, Vector3(1.15, 1.25, 1.50), Transform3D(Basis(Vector3.UP, w_rot), w_pos + m_local))
		var w_col := CollisionShape3D.new()
		var w_cs := BoxShape3D.new()
		w_cs.size = Vector3(seg_len_w + 0.5, 8.2, 1.55)
		w_col.shape = w_cs
		w_col.position = w_pos
		w_col.rotation.y = w_rot
		curtain_body.add_child(w_col)
		var w_occ := OccluderInstance3D.new()
		w_occ.name = "DuelWallOcc_%d" % wi
		var w_bx := BoxOccluder3D.new()
		w_bx.size = Vector3(seg_len_w, 7.6, 1.2)
		w_occ.occluder = w_bx
		w_occ.position = w_pos
		w_occ.rotation.y = w_rot
		curtain_body.add_child(w_occ)
		# Procedural stone corner bastion turret sealing every wall seam cleanly!
		_append_stone_drum(wall_st, 1.18, 1.32, 10.0, 12, Vector3(cos(a0) * wall_r, 5.0, sin(a0) * wall_r), true)
	wall_st.generate_normals()
	var curtain_mi := MeshInstance3D.new()
	curtain_mi.name = "DuelCurtainWallMesh3D"
	curtain_mi.mesh = wall_st.commit()
	curtain_mi.custom_aabb = AABB(Vector3(-34.0, -4.0, -34.0), Vector3(68.0, 24.0, 68.0))
	curtain_mi.material_override = dark_wall_mat
	curtain_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	curtain_body.add_child(curtain_mi)
	add_child(curtain_body)
	_arena_bodies.append(curtain_body)

	# Continuous 360-degree outer hillside horizon enclosure outside the walls (procedural ArrayMesh, zero sky void)
	var outer_hills := MeshInstance3D.new()
	outer_hills.name = "DuelOuterHillsideBackdrop3D"
	var oh_st := SurfaceTool.new()
	oh_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	_append_stone_drum(oh_st, 48.0, 44.0, 24.0, 36, Vector3.ZERO, false)
	oh_st.generate_normals()
	outer_hills.mesh = oh_st.commit()
	var oh_mat: StandardMaterial3D = Vault.make_pbr_material("granite_cliff", Color(0.28, 0.31, 0.30), Vector3(0.08, 0.08, 0.08), true, 0.95)
	oh_mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	outer_hills.material_override = oh_mat
	outer_hills.position = Vector3(0.0, 8.5, 0.0)
	outer_hills.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(outer_hills)

	# North Sculpted Gatehouse Arch + Closed Timber-and-Iron Portcullis Grille mounted flush into North Curtain Wall
	var gate_inst: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/duel/castle_gatehouse.glb")
	if gate_inst != null:
		gate_inst.name = "BlackthorneGatehouse3D"
		gate_inst.position = Vector3(0.0, 0.0, -(wall_r - 0.55))
		gate_inst.scale = Vector3(1.10, 0.90, 1.0)
		_apply_unified_stone_material(gate_inst, dark_wall_mat)
		add_child(gate_inst)
	var gate_doors := MeshInstance3D.new()
	gate_doors.name = "ClosedPortcullisDoors3D"
	gate_doors.mesh = _build_masonry_slab_mesh(Vector3(4.6, 5.2, 0.36))
	gate_doors.material_override = oak_mat
	gate_doors.position = Vector3(0.0, 2.6, -(wall_r - 0.20))
	add_child(gate_doors)
	for bar_x: float in [-1.6, -0.8, 0.0, 0.8, 1.6]:
		var pbar := MeshInstance3D.new()
		pbar.mesh = _build_masonry_slab_mesh(Vector3(0.10, 5.0, 0.44))
		pbar.material_override = iron_gate_mat
		pbar.position = Vector3(bar_x, 2.5, -(wall_r - 0.36))
		add_child(pbar)

	# Blackthorne Keep Silhouette rising cleanly BEHIND the North Battlements (strictly z <= -34m, FoundationSkirt hidden so ZERO box ever protrudes into courtyard!)
	var keep_backdrop: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/blackthorne-keep.glb")
	if keep_backdrop != null:
		keep_backdrop.name = "DuelBackdropKeepSilhouette"
		keep_backdrop.position = Vector3(0.0, -0.4, -(wall_r + 36.0))
		keep_backdrop.scale = Vector3.ONE * 0.65
		var fskirt: Node = keep_backdrop.find_child("FoundationSkirt", true, false)
		if fskirt is Node3D:
			(fskirt as Node3D).visible = false
		add_child(keep_backdrop)

	# Northern skylight + warm courtyard bounce fill + ReflectionProbe so shaded arena walls & plate armor NEVER crush to #000!
	var sky_fill := DirectionalLight3D.new()
	sky_fill.light_color = Color(0.76, 0.84, 0.96)
	sky_fill.light_energy = 0.88
	sky_fill.shadow_enabled = false
	sky_fill.rotation_degrees = Vector3(-42.0, 145.0, 0.0)
	add_child(sky_fill)

	var court_bounce := OmniLight3D.new()
	court_bounce.light_color = Color(1.0, 0.88, 0.72)
	court_bounce.light_energy = 2.05
	court_bounce.omni_range = 38.0
	court_bounce.shadow_enabled = false
	court_bounce.position = Vector3(0.0, 8.5, 0.0)
	add_child(court_bounce)

	var duel_probe := ReflectionProbe.new()
	duel_probe.name = "DuelCourtyardReflectionProbe"
	duel_probe.update_mode = ReflectionProbe.UPDATE_ONCE
	duel_probe.box_projection = true
	duel_probe.size = Vector3(38.0, 16.0, 38.0)
	duel_probe.position = Vector3(0.0, 5.5, 0.0)
	duel_probe.ambient_mode = ReflectionProbe.AMBIENT_COLOR
	duel_probe.ambient_color = Color(0.38, 0.40, 0.44)
	duel_probe.ambient_color_energy = 1.30
	duel_probe.intensity = 1.10
	add_child(duel_probe)

	# Varied Courtyard Tourney Dressing (heraldic pavilions, well, targets, ballista, cart, supply barrels — removed cramped horsemen!)
	for cprop: Array in [
		["res://assets_3d/props/medieval_tent.glb", Vector3(-12.2, 0.0, -4.5), 72.0, 0.72],
		["res://assets_3d/props/medieval_tent.glb", Vector3(12.2, 0.0, -4.5), -72.0, 0.72],
		["res://assets/models/characters/char_strong_knight_guard.glb", Vector3(-3.8, 0.0, -13.4), 12.0, 1.0],
		["res://assets/models/characters/char_champion_duelist.glb", Vector3(3.8, 0.0, -13.4), -12.0, 1.0],
		["res://assets_3d/duel/courtyard_well.glb", Vector3(-11.8, 0.0, -8.2), 25.0, 1.0],
		["res://assets_3d/duel/archery_target.glb", Vector3(11.6, 0.0, -7.8), -48.0, 1.0],
		["res://assets_3d/duel/siege_ballista.glb", Vector3(-11.8, 0.0, 6.2), 55.0, 0.92],
		["res://assets_3d/props/medieval_cart.glb", Vector3(11.4, 0.0, 7.0), -125.0, 0.95],
		["res://assets/models/props/prop_barrel/prop_barrel.gltf", Vector3(-9.5, 0.0, -10.2), 18.0, 1.20],
		["res://assets/models/props/prop_crate/prop_crate.gltf", Vector3(9.4, 0.0, -10.0), -32.0, 1.25]
	]:
		var cp: Node3D = WeaponSocketRig.load_glb_instance(str(cprop[0]))
		if cp != null:
			cp.position = cprop[1] as Vector3
			cp.rotation_degrees.y = float(cprop[2])
			cp.scale = Vector3.ONE * float(cprop[3])
			add_child(cp)

	# Single-draw-call real alpha-card Nordic Spruce backdrop ring BEHIND courtyard walls (BC7 VRAM-compressed!)
	var pine_inst: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/black-pine-lod.glb")
	if pine_inst != null:
		var pine_mesh: Mesh = null
		var stack: Array[Node] = [pine_inst]
		while not stack.is_empty():
			var cur: Node = stack.pop_back() as Node
			if cur is MeshInstance3D and (cur as MeshInstance3D).mesh != null:
				pine_mesh = (cur as MeshInstance3D).mesh.duplicate() as Mesh
				break
			for c: Node in cur.get_children():
				stack.append(c)
		pine_inst.free()
		if pine_mesh != null:
			for s_i: int in range(pine_mesh.get_surface_count()):
				var smat: Material = pine_mesh.surface_get_material(s_i)
				if smat is BaseMaterial3D:
					var bm: BaseMaterial3D = smat.duplicate() as BaseMaterial3D
					bm.cull_mode = BaseMaterial3D.CULL_DISABLED
					bm.roughness = maxf(0.84, bm.roughness)
					bm.backlight_enabled = true
					bm.backlight = Color(0.20, 0.28, 0.15)
					if bm.albedo_texture != null:
						bm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
						bm.alpha_scissor_threshold = 0.36
					pine_mesh.surface_set_material(s_i, bm)
			var rng := RandomNumberGenerator.new()
			rng.seed = 202624
			var mm := MultiMesh.new()
			mm.transform_format = MultiMesh.TRANSFORM_3D
			mm.mesh = pine_mesh
			mm.instance_count = 30
			for i: int in range(30):
				var ang: float = float(i) * TAU / 30.0 + rng.randf_range(-0.08, 0.08)
				var dist_t: float = rng.randf_range(21.5, 31.0)
				var sc: float = rng.randf_range(8.4, 12.2)
				var xf := Transform3D(Basis(Vector3.UP, rng.randf_range(0.0, TAU)).scaled(Vector3(sc * 1.38, sc * 0.94, sc * 1.38)), Vector3(cos(ang) * dist_t, -0.2, sin(ang) * dist_t))
				mm.set_instance_transform(i, xf)
			var mmi := MultiMeshInstance3D.new()
			mmi.name = "DuelForestRing3D"
			mmi.multimesh = mm
			mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			add_child(mmi)

	# 6 Named Black Banner Officers watching from clear timber viewing zones (>=2.6m clear of tents & >=1.9m clear of timber rail!)
	var spec_ids: Array[String] = ["togrul_garamov", "roderic_vale", "garrick_morn", "seraphine_ashford", "torren_reed", "kael_draven"]
	var spec_angs: Array[float] = [28.0, 62.0, 118.0, 152.0, 232.0, 308.0]
	for si: int in range(spec_angs.size()):
		var srad: float = deg_to_rad(spec_angs[si])
		var sp := Vector3(cos(srad) * (RING_RADIUS + 2.30), 0.0, sin(srad) * (RING_RADIUS + 2.30))
		var spec_rig := WeaponSocketRig.new()
		spec_rig.position = sp
		spec_rig.rotation.y = atan2(-sp.x, -sp.z)
		add_child(spec_rig)
		var sglb: String = Vault.get_character_glb(spec_ids[si])
		if sglb.is_empty():
			sglb = "res://assets/models/characters/char_black_banner_infantry.glb"
		spec_rig.setup_character(sglb, false)
		spec_rig.calibrate_medieval_materials(false)
		if spec_rig.has_mixamo_library():
			spec_rig.set_stance_mode(&"keep_relaxed")
			spec_rig.set_anim_tick_hz(15.0)
			if spec_rig.anim_player != null:
				spec_rig.anim_player.advance(float(si) * 0.43)
		_spectators.append(spec_rig)

func _apply_unified_stone_material(node: Node, mat: Material) -> void:
	if node is MeshInstance3D:
		(node as MeshInstance3D).material_override = mat
	for c: Node in node.get_children():
		_apply_unified_stone_material(c, mat)

func _spawn_duelists() -> void:
	eldar = EldarController.new()
	eldar.name = "DuelEldar"
	eldar.position = Vector3(0.0, 0.02, 4.4)
	add_child(eldar)
	eldar.combat_swing_tick.connect(_on_eldar_swing_tick)
	eldar.combat_bash_triggered.connect(_on_eldar_bash_triggered)

	opp_root = Node3D.new()
	opp_root.name = "DuelOpponent"
	opp_root.position = Vector3(0.0, 0.0, -4.4)
	add_child(opp_root)

	opp_rig = WeaponSocketRig.new()
	opp_rig.name = "OpponentRig"
	opp_root.add_child(opp_rig)
	opp_rig.setup_character("res://assets/models/characters/char_hostile_vanguard.glb")
	opp_rig.setup_locomotion_blend_tree()
	opp_rig.equip_weapon(WeaponData.make_preset("wpn_garamov_longsword"))
	opp_rig.equip_weapon(WeaponData.make_preset("wpn_kite_shield"))

func _set_arena_collision_enabled(enabled: bool) -> void:
	for b: StaticBody3D in _arena_bodies:
		if is_instance_valid(b):
			b.collision_layer = 1 if enabled else 0

func start_tournament_round(bracket_spec: Dictionary) -> void:
	## Thin multi-round Arena Tournament entry point forwarding round loadout & bracket metadata into Duel3D.
	var spec: Dictionary = bracket_spec.duplicate(true)
	spec["is_spar"] = true
	spec["is_tournament"] = true
	start_duel(spec)
	var lr: String = str(spec.get("loadout_right", ""))
	var ll: String = str(spec.get("loadout_left", ""))
	if eldar != null and not lr.is_empty():
		eldar.equip_weapon_id(lr)
		eldar.equip_weapon_id(ll)
	var rname: String = str(spec.get("round_name", "Tournament Round"))
	combat_callout.emit("TOURNAMENT: %s" % rname.to_upper(), UITokens.BRASS_BRIGHT)

func start_duel(spec: Dictionary) -> void:
	_duel_spec = spec.duplicate(true)
	var is_spar: bool = bool(spec.get("is_spar", false))
	var opp_hp: float = maxf(220.0 if is_spar else 190.0, float(spec.get("opponent_hp", 220.0 if is_spar else 190.0)))
	var opp_id: String = str(spec.get("opponent_id", ""))
	var opp_name: String = str(spec.get("opponent_name", ""))
	var opp_glb: String = str(spec.get("opponent_glb", ""))
	if opp_glb.is_empty() and not opp_id.is_empty():
		opp_glb = Vault.get_character_glb(opp_id)
	if opp_glb.is_empty() and not opp_name.is_empty():
		opp_glb = Vault.get_character_glb_by_name(opp_name)
	if opp_glb.is_empty():
		opp_glb = "res://assets/models/characters/char_cedric_ravenshield.glb" if is_spar else "res://assets/models/characters/char_hostile_vanguard.glb"
	var is_custom_glb: bool = Vault.is_custom_sculpted_glb(opp_glb)
	var opp_tint: Color = Color(0.20, 0.22, 0.27) if is_spar else Color(0.42, 0.14, 0.14)
	var opp_arch: StringName = &"cedric" if is_spar else &"hostile"

	_set_arena_collision_enabled(true)
	active = true
	visible = true
	for fl_p: GPUParticles3D in _brazier_flames:
		if is_instance_valid(fl_p):
			fl_p.emitting = true
	_duel_ended = false
	_end_delay = 0.0
	_duel_victory = false
	_hitstop_timer = 0.0
	_ai_decision_timer = 0.65
	_ai_block_timer = 0.0
	_ai_feint_cd = 2.0
	_cheer_timer = 0.0
	_stat_hits_landed = 0
	_stat_perfect_parries = 0
	_stat_guard_breaks = 0
	_stat_damage_dealt = 0.0

	# Position Eldar Garamov facing north toward challenger with synced canonical sword + kite shield!
	eldar.position = Vector3(0.0, 0.05, 4.4)
	eldar.velocity = Vector3.ZERO
	eldar._yaw = 0.0
	eldar._pitch = -0.14
	eldar.equip_weapon_id(CampaignState.equipped_right_weapon if not CampaignState.equipped_right_weapon.is_empty() else "wpn_garamov_longsword")
	eldar.equip_weapon_id(CampaignState.equipped_left_weapon if not CampaignState.equipped_left_weapon.is_empty() else "wpn_kite_shield")
	eldar.set_combat_mode(true, 180.0)
	eldar.set_first_person_mode(false)
	eldar.active_control = true
	eldar.set_keep_mouse_captured(true)
	eldar.camera.make_current()

	# Configure Opponent Rig & Duelist Combat State (preserving full custom sculpted GLB textures!)
	opp_root.position = Vector3(0.0, 0.0, -4.4)
	opp_root.rotation = Vector3.ZERO
	opp_rig.setup_character(opp_glb)
	opp_rig.setup_locomotion_blend_tree()
	if not is_custom_glb:
		opp_rig.apply_armor_palette(opp_tint, 0.72, 0.38)
		opp_rig.apply_character_regalia(opp_arch)
	opp_rig.equip_weapon(WeaponData.make_preset("wpn_garamov_longsword"))
	opp_rig.equip_weapon(WeaponData.make_preset("wpn_kite_shield"))
	if CampaignState != null and CampaignState.has_method("get_equipped_forged_weapon"):
		var fw: Variant = CampaignState.call("get_equipped_forged_weapon")
		_active_forged_weapon = (fw as Dictionary).duplicate(true) if fw is Dictionary else {}
	else:
		_active_forged_weapon.clear()
	opp_combat.reset(opp_hp, true)
	duel_ai.configure_for_opponent(opp_id if not opp_id.is_empty() else opp_name, is_spar)
	if hit_feel != null:
		hit_feel.reset_director()
	opp_rig.set_combat_upper_body_pose(true, int(opp_combat.phase), int(opp_combat.selected_dir), 0.0, true)

	if opp_rig != null:
		opp_rig.clear_dropped_weapons()
	if vfx_pool != null:
		vfx_pool.reset_pool()
	AudioManager.play_mood("war")
	AudioManager.play_sfx("war-horn")

func end_duel_and_hide() -> void:
	active = false
	visible = false
	for fl_p: GPUParticles3D in _brazier_flames:
		if is_instance_valid(fl_p):
			fl_p.emitting = false
	_set_arena_collision_enabled(false)
	if eldar != null:
		eldar.active_control = false
		eldar.set_keep_mouse_captured(false)
		eldar.set_combat_mode(false)
	if opp_rig != null:
		opp_rig.clear_dropped_weapons()
	if vfx_pool != null:
		vfx_pool.reset_pool()

func _make_courtyard_brazier_flame(pos: Vector3) -> GPUParticles3D:
	var gp := GPUParticles3D.new()
	gp.name = "DuelBrazierFlame3D"
	gp.position = pos
	gp.amount = 20
	gp.lifetime = 0.58
	gp.emitting = false
	var pm := ParticleProcessMaterial.new()
	pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_RING
	pm.emission_ring_radius = 0.14
	pm.emission_ring_inner_radius = 0.0
	pm.emission_ring_height = 0.04
	pm.direction = Vector3(0.0, 1.0, 0.0)
	pm.spread = 11.0
	pm.initial_velocity_min = 0.55
	pm.initial_velocity_max = 1.25
	pm.gravity = Vector3(0.0, 0.45, 0.0)
	pm.scale_min = 0.55
	pm.scale_max = 1.05
	var cgrad := Gradient.new()
	cgrad.offsets = PackedFloat32Array([0.0, 0.40, 0.80, 1.0])
	cgrad.colors = PackedColorArray([
		Color(1.0, 0.86, 0.42, 0.88),
		Color(0.98, 0.44, 0.10, 0.65),
		Color(0.62, 0.14, 0.03, 0.28),
		Color(0.18, 0.04, 0.01, 0.0)
	])
	var cramp := GradientTexture1D.new()
	cramp.gradient = cgrad
	pm.color_ramp = cramp
	gp.process_material = pm
	var q := QuadMesh.new()
	q.size = Vector2(0.24, 0.52)
	var grad := Gradient.new()
	grad.offsets = PackedFloat32Array([0.0, 0.48, 1.0])
	grad.colors = PackedColorArray([Color(1.0, 0.92, 0.65, 0.95), Color(1.0, 0.46, 0.10, 0.55), Color(0.5, 0.08, 0.01, 0.0)])
	var gtex := GradientTexture2D.new()
	gtex.gradient = grad
	gtex.fill = GradientTexture2D.FILL_RADIAL
	gtex.fill_from = Vector2(0.5, 0.55)
	gtex.fill_to = Vector2(0.5, 0.05)
	gtex.width = 32
	gtex.height = 32
	var qmat := StandardMaterial3D.new()
	qmat.albedo_texture = gtex
	qmat.vertex_color_use_as_albedo = true
	qmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	qmat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	qmat.billboard_mode = BaseMaterial3D.BILLBOARD_FIXED_Y
	qmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	qmat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	q.material = qmat
	gp.draw_pass_1 = q
	return gp

func are_all_braziers_lit() -> bool:
	if _brazier_flames.is_empty():
		return false
	for fl: GPUParticles3D in _brazier_flames:
		if not is_instance_valid(fl) or not fl.emitting:
			return false
	return true

func get_opponent_hp_ratio() -> float:
	return clampf(opp_combat.hp / maxf(1.0, opp_combat.max_hp), 0.0, 1.0)

func is_fps_viewmodel_visible() -> bool:
	return eldar != null and eldar.fps_viewmodel != null and eldar.fps_viewmodel.has_visible_viewmodel_meshes()

func count_cone_pine_meshes() -> int:
	## QA Assertion: zero primitive stacked-cone pine meshes exist in Duel3D!
	var bad: int = 0
	var mmi: MultiMeshInstance3D = get_node_or_null("DuelForestRing3D") as MultiMeshInstance3D
	if mmi != null and mmi.multimesh != null and mmi.multimesh.mesh != null:
		var has_alpha_card: bool = false
		for s_i: int in range(mmi.multimesh.mesh.get_surface_count()):
			var sm: Material = mmi.multimesh.mesh.surface_get_material(s_i)
			if sm is BaseMaterial3D and (sm as BaseMaterial3D).albedo_texture != null:
				has_alpha_card = true
		if not has_alpha_card:
			bad += 1
	return bad

func verify_blocking_shield_forward_dot() -> float:
	if eldar == null or eldar.rig == null:
		return 0.0
	eldar.combat_state.begin_block(DirectionalCombatState.AttackDir.RIGHT)
	eldar.rig.sample_mixamo_pose("shield_block", 0.5)
	var cam_fwd: Vector3 = -eldar.camera.global_transform.basis.z
	var d: float = eldar.rig.get_shield_block_alignment_dot(cam_fwd)
	eldar.rig.resume_mixamo_tree()
	return d

func trigger_qa_player_strike() -> bool:
	## Smoke-test helper: moves Eldar into duel range, launches a directional swing & verifies hit or block resolution!
	if eldar == null or opp_root == null:
		return false
	eldar.position = opp_root.position + Vector3(0.0, 0.02, 1.45)
	eldar._yaw = 0.0
	opp_combat.end_block()
	var hp_before: float = opp_combat.hp
	eldar.combat_state.begin_chamber(DirectionalCombatState.AttackDir.RIGHT)
	eldar.combat_state.phase_time = DirectionalCombatState.CHAMBER_MIN_TIME + 0.05
	eldar.combat_state.release_swing()
	_on_eldar_swing_tick(eldar.global_position + Vector3(0, 1.2, -0.3), eldar.global_position + Vector3(0, 1.2, -2.0), int(DirectionalCombatState.AttackDir.RIGHT), 34.0)
	return opp_combat.hp < hp_before

func trigger_qa_ai_strike_into_player_block() -> String:
	## Smoke-test helper: finishes any active swing recovery cleanly, raises Eldar's shield block, and resolves an incoming opponent swing!
	if eldar == null:
		return "none"
	eldar.combat_state.step(0.30)
	eldar.combat_state.step(0.35)
	eldar.combat_state.begin_block(DirectionalCombatState.AttackDir.OVERHEAD)
	var res: Dictionary = eldar.combat_state.evaluate_incoming_hit(DirectionalCombatState.AttackDir.OVERHEAD, 26.0, true)
	var outcome: String = str(res.get("outcome", "none"))
	if outcome == "perfect_parry":
		_stat_perfect_parries += 1
		opp_combat.apply_stagger(0.85)
		if eldar.fps_viewmodel != null:
			eldar.fps_viewmodel.trigger_parry_punch()
	return outcome

func verify_combat_weapon_and_cape_integrity() -> Dictionary:
	## QA Assertion: verifies Eldar's sword is in right hand pointing up-forward (NOT waist skewer), shields are strictly vertical on BOTH duelists, and cape never stretches!
	if eldar == null or eldar.rig == null or opp_rig == null:
		return { "ok": false }
	eldar.combat_state.end_block()
	eldar.rig.sample_mixamo_pose("idle_combat", 0.25)
	opp_rig.sample_mixamo_pose("idle_combat", 0.25)
	var hand_r_dist: float = eldar.rig.get_right_hand_to_weapon_world_dist()
	var hand_l_dist: float = eldar.rig.get_left_hand_to_shield_world_dist()
	var opp_hand_r_dist: float = opp_rig.get_right_hand_to_weapon_world_dist()
	var opp_hand_l_dist: float = opp_rig.get_left_hand_to_shield_world_dist()
	var blade_dot: float = eldar.rig.get_blade_combat_idle_up_forward_dot()
	var eldar_sh_vert: float = eldar.rig.get_shield_verticality_dot()
	var opp_sh_vert: float = opp_rig.get_shield_verticality_dot()
	var cape_ext: float = eldar.rig.get_cape_max_back_extent()
	eldar.rig.resume_mixamo_tree()
	opp_rig.resume_mixamo_tree()
	var ok: bool = hand_r_dist <= 0.05 and hand_l_dist <= 0.12 and opp_hand_r_dist <= 0.05 and opp_hand_l_dist <= 0.12 and blade_dot > 0.35 and eldar_sh_vert > 0.85 and opp_sh_vert > 0.85 and cape_ext < 0.35
	return {
		"ok": ok,
		"hand_r_dist": hand_r_dist,
		"hand_l_dist": hand_l_dist,
		"opp_hand_r_dist": opp_hand_r_dist,
		"opp_hand_l_dist": opp_hand_l_dist,
		"blade_dot": blade_dot,
		"eldar_sh_vert": eldar_sh_vert,
		"opp_sh_vert": opp_sh_vert,
		"cape_ext": cape_ext
	}

func _on_eldar_swing_tick(blade_base: Vector3, blade_tip: Vector3, attack_dir: int, dmg: float) -> void:
	if not active or _duel_ended or opp_root == null:
		return
	if hit_feel != null:
		hit_feel.push_blade_smear_sample(blade_base, blade_tip)
	var opp_center: Vector3 = opp_root.global_position + Vector3(0.0, 1.15, 0.0)
	var seg: Vector3 = blade_tip - blade_base
	var t_proj: float = clampf((opp_center - blade_base).dot(seg) / maxf(0.001, seg.length_squared()), 0.0, 1.0)
	var closest: Vector3 = blade_base + seg * t_proj
	var reach_bonus: float = 0.0
	var dmg_mult: float = 1.0
	if not _active_forged_weapon.is_empty():
		var fstats: Dictionary = _active_forged_weapon.get("stats", {}) as Dictionary
		var f_reach: float = float(fstats.get("reach_m", 1.0))
		reach_bonus = clampf(f_reach - 1.0, -0.15, 0.45)
		var f_cut: float = float(fstats.get("cut_damage", 34.0))
		dmg_mult = clampf(f_cut / 34.0, 0.80, 1.85)
	if closest.distance_to(opp_center) > (0.92 + reach_bonus):
		return

	eldar.combat_state.hit_registered_this_swing = true
	var to_attacker: Vector3 = (eldar.global_position - opp_root.global_position).normalized()
	var opp_fwd: Vector3 = opp_root.global_transform.basis.z.normalized()
	var frontal: bool = opp_fwd.dot(to_attacker) > 0.15
	var ss_mult: float = DirectionalCombatState.compute_sweetspot_multiplier(t_proj)
	var adj_dmg: float = dmg * ss_mult * dmg_mult
	var res: Dictionary = opp_combat.evaluate_incoming_hit(attack_dir as DirectionalCombatState.AttackDir, adj_dmg, frontal)
	var outcome: String = str(res.get("outcome", "hit"))

	if outcome == "chamber_parry" or outcome == "perfect_parry":
		eldar.combat_state.apply_stagger(float(res.get("stagger_attacker", 0.85)))
		_hitstop_timer = hit_feel.trigger_hitstop(0.85) if hit_feel != null else HITSTOP_DURATION
		eldar.add_camera_shake(0.28)
		if hit_feel != null:
			hit_feel.apply_trauma(0.58, to_attacker)
			hit_feel.spawn_parry_sparks(closest, 1.0)
		if vfx_pool != null:
			vfx_pool.spawn_spark(closest)
		AudioManager.play_sfx("sword-draw")
		combat_callout.emit("CHAMBER PARRIED!" if outcome == "chamber_parry" else "PARRIED!", Color(0.98, 0.86, 0.44))
		DestructibleFortification.trigger_phantom_punch(self, 0.52, "chamber_parry")
	elif outcome == "blocked":
		_hitstop_timer = hit_feel.trigger_hitstop(0.35) if hit_feel != null else HITSTOP_DURATION * 0.75
		eldar.add_camera_shake(0.14)
		if hit_feel != null:
			hit_feel.apply_trauma(0.28, to_attacker)
			hit_feel.spawn_shield_splinters(closest, 0.65)
		if vfx_pool != null:
			vfx_pool.spawn_spark(closest)
		AudioManager.play_sfx("sword-draw")
		combat_callout.emit("BLOCKED", Color(0.76, 0.84, 0.94))
	elif outcome == "guard_broken":
		_stat_guard_breaks += 1
		_stat_hits_landed += 1
		_stat_damage_dealt += float(res.get("damage", 0.0))
		_hitstop_timer = hit_feel.trigger_hitstop(1.0) if hit_feel != null else HITSTOP_DURATION * 1.2
		eldar.add_camera_shake(0.32)
		_cheer_timer = 1.6
		if hit_feel != null:
			hit_feel.apply_trauma(0.68, -to_attacker)
			hit_feel.spawn_shield_splinters(closest, 1.0)
		if vfx_pool != null:
			vfx_pool.spawn_spark(closest)
		Events.damage_dealt.emit(opp_center + Vector3(0, 0.6, 0), float(res.get("damage", 0.0)), true, true)
		AudioManager.play_sfx("sword-draw")
		combat_callout.emit("GUARD BROKEN!", UITokens.BRASS_BRIGHT)
	elif outcome == "hit":
		var dealt: float = float(res.get("damage", adj_dmg))
		_stat_hits_landed += 1
		_stat_damage_dealt += dealt
		_hitstop_timer = hit_feel.trigger_hitstop(clampf(dealt / 50.0, 0.25, 1.0)) if hit_feel != null else HITSTOP_DURATION
		eldar.add_camera_shake(0.22)
		_cheer_timer = 1.2
		if hit_feel != null:
			hit_feel.apply_trauma(0.45, -to_attacker)
			hit_feel.spawn_parry_sparks(closest, 0.72)
		if opp_rig != null:
			opp_rig.trigger_hit_flash()
		if vfx_pool != null:
			vfx_pool.spawn_spark(closest)
		Events.damage_dealt.emit(opp_center + Vector3(0, 0.6, 0), dealt, dealt >= 36.0, true)
		AudioManager.play_sfx("sword-draw")
		var d_tree: SceneTree = get_tree()
		if d_tree != null:
			var b_dir := Vector2(-1.0 if attack_dir == DirectionalCombatState.AttackDir.RIGHT else 1.0, -0.35 if attack_dir == DirectionalCombatState.AttackDir.OVERHEAD else 0.0)
			d_tree.call_group("cinematic_post_fx", "trigger_melee_blur", 0.65, b_dir)

func _on_eldar_bash_triggered(origin: Vector3, fwd: Vector3) -> void:
	if not active or _duel_ended or opp_root == null:
		return
	var diff: Vector3 = (opp_root.global_position + Vector3(0, 1.0, 0)) - origin
	if diff.length() <= 2.15 and diff.normalized().dot(fwd) > 0.35:
		var res: Dictionary = opp_combat.evaluate_incoming_bash(true)
		var out_str: String = str(res.get("outcome", ""))
		if out_str == "guard_broken":
			_stat_guard_breaks += 1
			combat_callout.emit("GUARD BROKEN!", UITokens.BRASS_BRIGHT)
		else:
			combat_callout.emit("SHIELD BASH!", UITokens.BRASS_BRIGHT)
		_hitstop_timer = HITSTOP_DURATION
		eldar.add_camera_shake(0.24)
		if vfx_pool != null:
			vfx_pool.spawn_spark(opp_root.global_position + Vector3(0, 1.1, 0))

func _physics_process(delta: float) -> void:
	if not visible:
		return
	var t: float = Time.get_ticks_msec() * 0.001
	for i: int in range(_brazier_lights.size()):
		_brazier_lights[i].light_energy = 1.25 + sin(t * 6.8 + float(i) * 1.4) * 0.14

	if not active:
		return
	if _hitstop_timer > 0.0:
		_hitstop_timer = maxf(0.0, _hitstop_timer - delta)
		return

	# Keep Eldar strictly inside the circular courtyard kerb
	var ep_xz := Vector2(eldar.position.x, eldar.position.z)
	if ep_xz.length() > RING_RADIUS - 0.55:
		ep_xz = ep_xz.normalized() * (RING_RADIUS - 0.55)
		eldar.position.x = ep_xz.x
		eldar.position.z = ep_xz.y

	# Animate cheering Black Banner spectators around the perimeter
	if _cheer_timer > 0.0:
		_cheer_timer = maxf(0.0, _cheer_timer - delta)
	for i: int in range(_spectators.size()):
		var sp: Node3D = _spectators[i]
		if is_instance_valid(sp):
			var bounce: float = absf(sin(t * 9.0 + float(i))) * 0.09 if _cheer_timer > 0.0 else sin(t * 1.8 + float(i)) * 0.012
			sp.position.y = bounce

	if _duel_ended:
		if opp_rig != null:
			var sw_d: Node3D = opp_rig.get_dropped_right_weapon()
			var sh_d: Node3D = opp_rig.get_dropped_left_weapon()
			if sw_d is RigidBody3D:
				HitFeelDirector.settle_dropped_weapon_body(sw_d as RigidBody3D, 0.0)
			if sh_d is RigidBody3D:
				HitFeelDirector.settle_dropped_weapon_body(sh_d as RigidBody3D, 0.0)
		_end_delay -= delta
		if _end_delay <= 0.0:
			active = false
			eldar.active_control = false
			eldar.set_keep_mouse_captured(false)
			duel_finished.emit(_duel_victory, {
				"opponent_name": str(_duel_spec.get("opponent_name", "Challenger")),
				"is_spar": bool(_duel_spec.get("is_spar", false)),
				"is_rematch": bool(_duel_spec.get("is_rematch", false)),
				"party_id": str(_duel_spec.get("party_id", "")),
				"hits_landed": _stat_hits_landed,
				"perfect_parries": _stat_perfect_parries,
				"guard_breaks": _stat_guard_breaks,
				"damage_dealt": int(roundf(_stat_damage_dealt))
			})
		return

	_step_duelist_ai(delta)

	# Check win/loss conditions (Mixamo death_flat collapses cleanly on dirt + detaches weapons flat; ZERO double -88deg flip!)
	if opp_combat.hp <= 0.0:
		_duel_ended = true
		_duel_victory = true
		_end_delay = 1.35
		_cheer_timer = 3.0
		opp_rig.drop_weapons_on_death(self)
		opp_rig.flatten_corpse_limbs()
		if not opp_rig.has_mixamo_library():
			opp_root.rotation_degrees.x = -88.0
			opp_root.position.y = 0.14
		combat_callout.emit("HONOR DUEL VICTORY!", UITokens.BRASS_BRIGHT)
		DestructibleFortification.trigger_phantom_punch(self, 0.82, "tournament_ko")
		AudioManager.play_sfx("war-horn")
	elif eldar.combat_state.hp <= 0.0:
		_duel_ended = true
		_duel_victory = false
		_end_delay = 1.15
		combat_callout.emit("YIELDED THE RING", Color(0.95, 0.55, 0.50))

func _step_duelist_ai(delta: float) -> void:
	var to_player: Vector3 = eldar.global_position - opp_root.global_position
	to_player.y = 0.0
	var dist: float = to_player.length()
	var dir_p: Vector3 = to_player.normalized() if dist > 0.01 else Vector3.BACK
	opp_root.basis = TransformOracle.slerp_basis(
		opp_root.basis,
		TransformOracle.basis_from_forward_up(-dir_p, Vector3.UP),
		1.0 - exp(-9.5 * delta)
	)
	if _ai_decision_timer > 0.0:
		_ai_decision_timer = maxf(0.0, _ai_decision_timer - delta)
		duel_ai._decision_timer = maxf(duel_ai._decision_timer, _ai_decision_timer)
	var ai_out: Dictionary = duel_ai.step_decision(delta, opp_combat, eldar.combat_state, dist, dir_p)
	var move_v: Vector3 = ai_out.get("move_vel", Vector3.ZERO) as Vector3
	if move_v.length_squared() > 0.01:
		opp_root.position += move_v * delta
		var op_xz := Vector2(opp_root.position.x, opp_root.position.z)
		if op_xz.length() > RING_RADIUS - 0.65:
			op_xz = op_xz.normalized() * (RING_RADIUS - 0.65)
			opp_root.position.x = op_xz.x
			opp_root.position.z = op_xz.y
	if opp_rig != null:
		opp_rig.update_locomotion_blend(clampf(move_v.length() / 4.5, 0.0, 1.0))

	if opp_combat.phase == DirectionalCombatState.CombatPhase.ACTIVE and not opp_combat.hit_registered_this_swing:
		if dist < 2.30:
			opp_combat.hit_registered_this_swing = true
			var to_opp: Vector3 = (opp_root.global_position - eldar.global_position).normalized()
			var eldar_fwd: Vector3 = -Basis(Vector3.UP, eldar._yaw).z
			var frontal: bool = eldar_fwd.dot(to_opp) > 0.10
			var res: Dictionary = eldar.combat_state.evaluate_incoming_hit(opp_combat.active_dir, 22.0, frontal)
			var outcome: String = str(res.get("outcome", "hit"))
			var spark_p: Vector3 = eldar.global_position + Vector3(0.0, 1.2, 0.0) + eldar_fwd * 0.55
			if outcome == "perfect_parry" or outcome == "chamber_parry":
				_stat_perfect_parries += 1
				opp_combat.apply_stagger(float(res.get("stagger_attacker", 0.85)))
				_hitstop_timer = hit_feel.trigger_hitstop(0.88) if hit_feel != null else HITSTOP_DURATION * 1.25
				eldar.add_camera_shake(0.30)
				_cheer_timer = 1.6
				if eldar.fps_viewmodel != null:
					eldar.fps_viewmodel.trigger_parry_punch()
				if hit_feel != null:
					hit_feel.apply_trauma(0.55, -to_opp)
					hit_feel.spawn_parry_sparks(spark_p, 1.0)
				if vfx_pool != null:
					vfx_pool.spawn_spark(spark_p)
				AudioManager.play_sfx("sword-draw")
				combat_callout.emit("CHAMBER PARRY!" if outcome == "chamber_parry" else "PERFECT PARRY!", Color(0.98, 0.88, 0.44))
			elif outcome == "blocked":
				_hitstop_timer = hit_feel.trigger_hitstop(0.32) if hit_feel != null else HITSTOP_DURATION * 0.7
				eldar.add_camera_shake(0.16)
				if hit_feel != null:
					hit_feel.spawn_shield_splinters(spark_p, 0.70)
				if vfx_pool != null:
					vfx_pool.spawn_spark(spark_p)
				AudioManager.play_sfx("sword-draw")
				combat_callout.emit("BLOCKED", Color(0.76, 0.84, 0.94))
			elif outcome == "hit" or outcome == "guard_broken":
				var dealt: float = float(res.get("damage", 22.0))
				_hitstop_timer = hit_feel.trigger_hitstop(0.60) if hit_feel != null else HITSTOP_DURATION
				eldar.add_camera_shake(0.34)
				if hit_feel != null:
					hit_feel.apply_trauma(0.62, -to_opp)
				if eldar.rig != null:
					eldar.rig.trigger_hit_flash()
				if vfx_pool != null:
					vfx_pool.spawn_spark(spark_p)
				Events.damage_dealt.emit(eldar.global_position + Vector3(0, 1.6, 0), dealt, false, false)
				AudioManager.play_sfx("sword-draw")
				if outcome == "guard_broken":
					combat_callout.emit("SHIELD BROKEN!", Color(0.96, 0.42, 0.36))

	if opp_rig != null:
		opp_rig.set_combat_upper_body_pose(
			true,
			int(opp_combat.phase),
			int(opp_combat.active_dir if opp_combat.phase == DirectionalCombatState.CombatPhase.CHAMBER or opp_combat.phase == DirectionalCombatState.CombatPhase.ACTIVE else opp_combat.block_dir),
			opp_combat.get_active_swing_progress(),
			opp_combat.has_shield and opp_combat.shield_hp > 0.0
		)
