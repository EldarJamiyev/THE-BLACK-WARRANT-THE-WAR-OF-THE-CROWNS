class_name OverworldTravelController
extends Node3D
## OverworldTravelController — Physical animated mounted warband (mounted_eldar_mortuus.glb + trailing bannermen),
## road-weighted Catmull-Rom A* pathing, brass/parchment dotted route preview, time-coupled travel speed modifiers,
## and deterministic QA travel-motion frame stepping.

signal travel_status_changed(speed_kmh: float, target_name: String, paused: bool, terrain_tag: String)

const WORLD_W: float = 320.0
const WORLD_H: float = 160.0
const MIN_MARCH_KMH: float = 4.2
const MAX_MARCH_KMH: float = 7.5
const ROAD_SAMPLE_STEP_M: float = 0.75
const ROAD_Y_OFFSET_M: float = 0.12
const MAX_PASSABLE_SLOPE_DEG: float = 28.0

var army_node: Node3D = null
var _party_lod_close: Node3D = null
var _party_lod_regional: Node3D = null
var _party_lod_strategic: Node3D = null
var _party_lod_ship: Node3D = null
var _party_hoof_dust: GPUParticles3D = null
var _march_line_mi: MeshInstance3D = null
var _march_line_mesh: ImmediateMesh = null
var _active_route_mesh_count: int = 0
var _last_status_emit: float = -1.0
var _last_status_key: String = ""
var _day_grain_wage_accum: float = 0.0
var _current_terrain_tag: String = "Road"
var _current_speed_kmh: float = 0.0

var _height_sampler: Callable
var _ocean_checker: Callable
var _settlement_positions: Dictionary = {}

func setup(
	settlement_positions: Dictionary,
	height_sampler: Callable,
	ocean_checker: Callable
) -> void:
	_settlement_positions = settlement_positions
	_height_sampler = height_sampler
	_ocean_checker = ocean_checker
	_build_march_path_mesh()
	_build_player_army()

func has_three_lod_mounted_party() -> bool:
	return _party_lod_close != null and _party_lod_regional != null and _party_lod_strategic != null

func get_active_route_mesh_count() -> int:
	return _active_route_mesh_count

func _set_shadow_recursive(node: Node, cast_shadows: bool) -> void:
	if node is GeometryInstance3D:
		var gi: GeometryInstance3D = node as GeometryInstance3D
		gi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if cast_shadows else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for c: Node in node.get_children():
		_set_shadow_recursive(c, cast_shadows)

func _build_march_path_mesh() -> void:
	_march_line_mesh = ImmediateMesh.new()
	_march_line_mi = MeshInstance3D.new()
	_march_line_mi.name = "MarchRouteRibbon"
	_march_line_mi.mesh = _march_line_mesh
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.albedo_color = Color(0.88, 0.72, 0.38, 0.90)
	mat.vertex_color_use_as_albedo = true
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.no_depth_test = false
	mat.render_priority = 4
	_march_line_mi.material_override = mat
	_march_line_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_march_line_mi)

func _build_player_army() -> void:
	army_node = Node3D.new()
	army_node.name = "MountedParty3D"

	# LOD 0 — Close Tracking: Mounted Eldar Garamov on Mortuus + 2 trailing bannermen
	_party_lod_close = Node3D.new()
	_party_lod_close.name = "LOD_Close_Mounted"
	var mounted_close: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/parties/mounted_eldar_mortuus.glb")
	if mounted_close != null:
		mounted_close.scale = Vector3.ONE * 0.13
		_set_shadow_recursive(mounted_close, false)
		_party_lod_close.add_child(mounted_close)
		for offset: Vector3 in [Vector3(-0.34, 0.0, 0.42), Vector3(0.34, 0.0, 0.46)]:
			var escort: Node3D = mounted_close.duplicate() as Node3D
			escort.scale = Vector3.ONE * 0.095
			escort.position = offset
			_set_shadow_recursive(escort, false)
			_party_lod_close.add_child(escort)
	army_node.add_child(_party_lod_close)

	# LOD 1 — Regional Zoom: Crisp mounted rider at elevated regional scale
	_party_lod_regional = Node3D.new()
	_party_lod_regional.name = "LOD_Regional_Mounted"
	if mounted_close != null:
		var mounted_reg: Node3D = mounted_close.duplicate() as Node3D
		mounted_reg.scale = Vector3.ONE * 0.19
		_set_shadow_recursive(mounted_reg, false)
		_party_lod_regional.add_child(mounted_reg)
	_party_lod_regional.visible = false
	army_node.add_child(_party_lod_regional)

	# LOD 2 — Strategic Continent Zoom: Heraldic Black Banner tabletop piece
	_party_lod_strategic = Node3D.new()
	_party_lod_strategic.name = "LOD_Strategic_Banner"
	var strat_piece: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/settlements/tabletop_war_banner.glb")
	if strat_piece != null:
		strat_piece.scale = Vector3.ONE * 0.30
		_set_shadow_recursive(strat_piece, false)
		_party_lod_strategic.add_child(strat_piece)
	_party_lod_strategic.visible = false
	army_node.add_child(_party_lod_strategic)

	# Naval Transit Cog Ship over sea lanes
	_party_lod_ship = Node3D.new()
	_party_lod_ship.name = "LOD_Naval_CogShip"
	var ship_piece: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/parties/party_cog_ship.glb")
	if ship_piece != null:
		ship_piece.scale = Vector3.ONE * 0.32
		_set_shadow_recursive(ship_piece, false)
		_party_lod_ship.add_child(ship_piece)
	_party_lod_ship.visible = false
	army_node.add_child(_party_lod_ship)

	# Subtle hoof-kick dust particles while marching on land
	_party_hoof_dust = GPUParticles3D.new()
	_party_hoof_dust.name = "MortuusHoofDust"
	_party_hoof_dust.amount = 18
	_party_hoof_dust.lifetime = 0.9
	_party_hoof_dust.emitting = false
	var dpmat := ParticleProcessMaterial.new()
	dpmat.direction = Vector3(0.0, 0.6, 1.0)
	dpmat.spread = 32.0
	dpmat.initial_velocity_min = 0.25
	dpmat.initial_velocity_max = 0.55
	dpmat.gravity = Vector3(0.0, -0.3, 0.0)
	dpmat.scale_min = 0.14
	dpmat.scale_max = 0.32
	_party_hoof_dust.process_material = dpmat
	var dq := QuadMesh.new()
	dq.size = Vector2(0.28, 0.28)
	var dmat := StandardMaterial3D.new()
	dmat.albedo_color = Color(0.62, 0.56, 0.48, 0.26)
	dmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	dmat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	dmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	dq.material = dmat
	_party_hoof_dust.draw_pass_1 = dq
	_party_hoof_dust.position = Vector3(0.0, 0.15, 0.45)
	army_node.add_child(_party_hoof_dust)

	add_child(army_node)

func _sample_y(wx: float, wz: float) -> float:
	if _height_sampler.is_valid():
		var u: float = clampf(wx / WORLD_W + 0.5, 0.0, 1.0)
		var v: float = clampf(wz / WORLD_H + 0.5, 0.0, 1.0)
		return float(_height_sampler.call(u, v))
	return 0.24

func _is_ocean(wp: Vector3) -> bool:
	if _ocean_checker.is_valid():
		return bool(_ocean_checker.call(wp))
	return false

func eval_catmull_rom_road(a_id: String, b_id: String, t_val: float) -> Vector3:
	if not _settlement_positions.has(a_id) or not _settlement_positions.has(b_id):
		return Vector3.ZERO
	var p1: Vector3 = _settlement_positions[a_id] as Vector3
	var p2: Vector3 = _settlement_positions[b_id] as Vector3
	var chord: Vector3 = p2 - p1
	chord.y = 0.0
	var c_len: float = chord.length()
	if c_len < 0.05:
		return p1
	var perp: Vector3 = Vector3(-chord.z, 0.0, chord.x).normalized()
	var h_seed: float = float((a_id.hash() ^ b_id.hash()) % 100) / 100.0 - 0.5
	var bend: float = c_len * 0.12 * signf(h_seed if absf(h_seed) > 0.05 else 0.2)
	var p0: Vector3 = p1 - chord * 0.45 - perp * bend
	var p3: Vector3 = p2 + chord * 0.45 - perp * bend
	var tt: float = clampf(t_val, 0.0, 1.0)
	var t2: float = tt * tt
	var t3: float = t2 * tt
	var pos: Vector3 = 0.5 * (
		(2.0 * p1)
		+ (-p0 + p2) * tt
		+ (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2
		+ (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3
	)
	if _is_ocean(pos):
		pos.y = 0.14
	else:
		pos.y = maxf(0.24, _sample_y(pos.x, pos.z)) + ROAD_Y_OFFSET_M
	return pos

func sample_slope_deg_at(wx: float, wz: float, probe_m: float = 0.75) -> float:
	var h_l: float = _sample_y(wx - probe_m, wz)
	var h_r: float = _sample_y(wx + probe_m, wz)
	var h_d: float = _sample_y(wx, wz - probe_m)
	var h_u: float = _sample_y(wx, wz + probe_m)
	var gx: float = (h_r - h_l) / maxf(0.1, probe_m * 2.0)
	var gz: float = (h_u - h_d) / maxf(0.1, probe_m * 2.0)
	return rad_to_deg(atan(sqrt(gx * gx + gz * gz)))

func clamp_to_passable_slope(prev_pt: Vector3, next_pt: Vector3, max_slope_deg: float = MAX_PASSABLE_SLOPE_DEG) -> Vector3:
	if _is_ocean(next_pt):
		return next_pt
	var horiz_d: float = Vector2(next_pt.x - prev_pt.x, next_pt.z - prev_pt.z).length()
	if horiz_d < 0.05:
		return next_pt
	var step_slope_deg: float = rad_to_deg(atan(absf(next_pt.y - prev_pt.y) / horiz_d))
	if step_slope_deg <= max_slope_deg:
		return next_pt
	var max_rise: float = tan(deg_to_rad(max_slope_deg)) * horiz_d
	var clamped_y: float = prev_pt.y + signf(next_pt.y - prev_pt.y) * max_rise
	return Vector3(next_pt.x, maxf(0.24 + ROAD_Y_OFFSET_M, clamped_y), next_pt.z)

func sample_road_polyline(a_id: String, b_id: String, step_m: float = ROAD_SAMPLE_STEP_M) -> Array[Vector3]:
	var pts: Array[Vector3] = []
	if not _settlement_positions.has(a_id) or not _settlement_positions.has(b_id):
		return pts
	var p_start: Vector3 = _settlement_positions[a_id] as Vector3
	var p_end: Vector3 = _settlement_positions[b_id] as Vector3
	var seg_len: float = Vector2(p_end.x - p_start.x, p_end.z - p_start.z).length()
	var steps: int = clampi(int(ceilf(seg_len / maxf(0.25, step_m))), 16, 160)
	var prev_pt := Vector3.ZERO
	for i: int in range(steps + 1):
		var raw_pt: Vector3 = eval_catmull_rom_road(a_id, b_id, float(i) / float(steps))
		if i > 0:
			raw_pt = clamp_to_passable_slope(prev_pt, raw_pt, MAX_PASSABLE_SLOPE_DEG)
		prev_pt = raw_pt
		pts.append(raw_pt)
	return pts

static func compute_real_march_speed_kmh(
	terrain_tag: String,
	on_road: bool,
	paused: bool,
	cavalry_ratio: float = 0.25,
	cargo_ratio: float = 0.20,
	wounded_ratio: float = 0.0
) -> float:
	## Decouples real-world marching speed (4.2–7.5 km/h; 0.0 km/h paused) from time-scale (1x/2x/3x).
	if paused:
		return 0.0
	var base: float = 5.4
	if on_road:
		base += 0.95
	var low_t: String = terrain_tag.to_lower()
	if low_t.contains("mountain") or low_t.contains("snow"):
		base -= 1.05
	elif low_t.contains("forest"):
		base -= 0.55
	var cav_bonus: float = clampf(cavalry_ratio, 0.0, 1.0) * 1.45
	var cargo_pen: float = clampf(cargo_ratio, 0.0, 1.0) * 0.85
	var wound_pen: float = clampf(wounded_ratio, 0.0, 1.0) * 0.70
	return clampf(base + cav_bonus - cargo_pen - wound_pen, MIN_MARCH_KMH, MAX_MARCH_KMH)

func _compute_terrain_and_speed_factor(world_pos: Vector3, on_road: bool) -> Dictionary:
	var tag: String = "Open"
	var mult: float = 1.0
	if _is_ocean(world_pos):
		return {"tag": "Sea Lane", "mult": 0.92}
	if on_road:
		tag = "Road"
		mult = 1.30
	elif world_pos.y > 4.2:
		tag = "Mountain"
		mult = 0.65
	elif world_pos.z < -8.0 and world_pos.y > 1.8:
		tag = "Forest"
		mult = 0.75
	if CampaignState.is_winter or CampaignState.winter_blend > 0.65:
		mult *= 0.80
		tag = tag + " · Snow"
	# Cavalry / cargo speed factor: lighter Black Banner column moves briskly
	var troop_count: int = maxi(1, CampaignState.black_banner_active)
	var cargo_factor: float = clampf(1.12 - float(troop_count) * 0.00028, 0.78, 1.12)
	return {"tag": tag, "mult": mult * cargo_factor}

func command_party_to_settlement(settlement_id: String) -> bool:
	if settlement_id.is_empty() or not _settlement_positions.has(settlement_id):
		return false
	if settlement_id == CampaignState.player_location_id:
		return false
	CampaignState.command_march_to(settlement_id)
	if CampaignState.speed == 0:
		CampaignState.speed = 1
	_emit_travel_status(true)
	return true

func capture_travel_motion_frame(step_frac: float) -> void:
	if army_node == null:
		return
	var start_id: String = "blackthorne_keep"
	var end_id: String = "greybridge_crossing"
	if not _settlement_positions.has(end_id):
		end_id = "greybridge"
	if not _settlement_positions.has(start_id) or not _settlement_positions.has(end_id):
		return
	var f: float = clampf(step_frac, 0.0, 1.0)
	var pt: Vector3 = eval_catmull_rom_road(start_id, end_id, f)
	var ahead: Vector3 = eval_catmull_rom_road(start_id, end_id, minf(1.0, f + 0.04))
	army_node.visible = true
	army_node.position = pt + Vector3(0.0, absf(sin(f * PI * 6.0)) * 0.06, 0.0)
	if pt.distance_squared_to(ahead) > 0.001:
		army_node.look_at(Vector3(ahead.x, army_node.position.y, ahead.z), Vector3.UP)
	if _party_lod_close != null:
		_party_lod_close.visible = true
	if _party_lod_regional != null:
		_party_lod_regional.visible = false
	if _party_lod_strategic != null:
		_party_lod_strategic.visible = false
	if _party_lod_ship != null:
		_party_lod_ship.visible = false
	_update_multi_hop_march_path_visual(start_id, end_id, f)
	_current_terrain_tag = "Road"
	var spd_info_qa: Dictionary = CampaignState.compute_party_speed_breakdown()
	_current_speed_kmh = clampf(float(spd_info_qa.get("total_kmh", 4.8)) * 1.12, MIN_MARCH_KMH, MAX_MARCH_KMH)
	_emit_travel_status(true)

func update_travel(delta: float, title_orbit_mode: bool, cam_dist: float) -> void:
	if army_node == null:
		return
	var t: float = Time.get_ticks_msec() * 0.001
	var on_ocean: bool = _is_ocean(army_node.position)
	army_node.visible = not title_orbit_mode
	if _party_lod_ship != null:
		_party_lod_ship.visible = on_ocean
	if _party_lod_close != null and _party_lod_regional != null and _party_lod_strategic != null:
		_party_lod_close.visible = (not on_ocean) and (cam_dist < 26.0)
		_party_lod_regional.visible = (not on_ocean) and (cam_dist >= 26.0 and cam_dist < 58.0)
		_party_lod_strategic.visible = (not on_ocean) and (cam_dist >= 58.0)

	var a_id: String = CampaignState.player_location_id
	if not _settlement_positions.has(a_id):
		return
	var a_pos: Vector3 = _settlement_positions[a_id] as Vector3
	var is_riding: bool = (not CampaignState.march_target_id.is_empty() and _settlement_positions.has(CampaignState.march_target_id))

	if _party_hoof_dust != null:
		_party_hoof_dust.emitting = is_riding and (not on_ocean) and CampaignState.speed > 0 and not title_orbit_mode

	if is_riding:
		var b_id: String = CampaignState.march_target_id
		var mix_p: Vector3 = eval_catmull_rom_road(a_id, b_id, CampaignState.march_progress)
		var ahead_p: Vector3 = eval_catmull_rom_road(a_id, b_id, minf(1.0, CampaignState.march_progress + 0.035))
		var cur_sea: bool = _is_ocean(mix_p)
		var mod_info: Dictionary = _compute_terrain_and_speed_factor(mix_p, not cur_sea)
		_current_terrain_tag = str(mod_info["tag"])
		var spd_mult: float = float(mod_info["mult"])
		var time_scale: float = float(maxi(0, CampaignState.speed))
		var base_party_kmh: float = float(CampaignState.compute_party_speed_breakdown().get("total_kmh", 4.8))
		_current_speed_kmh = clampf(base_party_kmh * spd_mult, MIN_MARCH_KMH, MAX_MARCH_KMH) if time_scale > 0.0 else 0.0

		if time_scale > 0.0 and not title_orbit_mode:
			_day_grain_wage_accum += delta * time_scale
			if _day_grain_wage_accum >= 24.0:
				_day_grain_wage_accum = 0.0
				var daily_grain: int = maxi(1, int(CampaignState.black_banner_active / 40))
				var daily_wage: int = maxi(5, int(CampaignState.black_banner_active / 4))
				CampaignState.winter_grain_t = maxi(0, CampaignState.winter_grain_t - daily_grain)
				CampaignState.treasury_sm = maxi(0, CampaignState.treasury_sm - daily_wage)

		if cur_sea:
			mix_p.y = 0.06 + sin(t * 2.8) * 0.025
			army_node.position = mix_p
		else:
			var gait_hz: float = 11.5 if CampaignState.speed >= 3 else (8.8 if CampaignState.speed == 2 else 6.8)
			var gallop_bob: float = absf(sin(t * gait_hz)) * (0.065 if CampaignState.speed > 0 else 0.0)
			army_node.position = mix_p + Vector3(0.0, gallop_bob, 0.0)
		if mix_p.distance_squared_to(ahead_p) > 0.001:
			army_node.look_at(Vector3(ahead_p.x, army_node.position.y, ahead_p.z), Vector3.UP)
			if cur_sea:
				army_node.rotation.z += sin(t * 2.4) * 0.07
			elif CampaignState.speed > 0:
				army_node.rotation.x += sin(t * 8.0) * 0.08
				army_node.rotation.z += cos(t * 4.0) * 0.04
		_update_multi_hop_march_path_visual(a_id, b_id, CampaignState.march_progress)
	else:
		var camp_p: Vector3 = a_pos + Vector3(2.8, 0.0, 2.0)
		camp_p.y = maxf(0.24, _sample_y(camp_p.x, camp_p.z))
		army_node.position = camp_p
		_current_speed_kmh = 0.0
		_current_terrain_tag = "Garrison"
		_active_route_mesh_count = 0
		if _march_line_mesh != null:
			_march_line_mesh.clear_surfaces()

	_last_status_emit += delta
	if _last_status_emit >= 0.25:
		_emit_travel_status(false)

func _emit_travel_status(force: bool) -> void:
	var target_name: String = ""
	if not CampaignState.march_target_id.is_empty():
		var s: Dictionary = Vault.settlements_by_id.get(CampaignState.march_target_id, {}) as Dictionary
		target_name = str(s.get("name", CampaignState.march_target_id))
	var paused: bool = (CampaignState.speed <= 0)
	var key: String = "%.1f|%s|%s|%s" % [_current_speed_kmh, target_name, str(paused), _current_terrain_tag]
	if force or key != _last_status_key:
		_last_status_key = key
		_last_status_emit = 0.0
		travel_status_changed.emit(_current_speed_kmh, target_name, paused, _current_terrain_tag)

func _update_multi_hop_march_path_visual(cur_a: String, cur_b: String, cur_prog: float) -> void:
	if _march_line_mesh == null:
		return
	_march_line_mesh.clear_surfaces()
	_active_route_mesh_count = 0
	var seen_edges: Dictionary = { "%s|%s" % [cur_a, cur_b]: true, "%s|%s" % [cur_b, cur_a]: true }
	var hops: Array[Array] = [[cur_a, cur_b, cur_prog]]
	var prev_hop: String = cur_b
	for nxt: String in CampaignState.active_march_path:
		if nxt == prev_hop or nxt == cur_a:
			continue
		var ekey: String = "%s|%s" % [prev_hop, nxt]
		if seen_edges.has(ekey):
			continue
		if _settlement_positions.has(prev_hop) and _settlement_positions.has(nxt):
			seen_edges[ekey] = true
			seen_edges["%s|%s" % [nxt, prev_hop]] = true
			hops.append([prev_hop, nxt, 0.0])
			prev_hop = nxt
	var raw_pts: Array[Vector3] = []
	var fg_pos: Vector3 = _settlement_positions.get("frostgate", Vector3(9999.0, 0.0, 9999.0)) as Vector3
	for hop: Array in hops:
		var ha: String = str(hop[0])
		var hb: String = str(hop[1])
		var start_t: float = float(hop[2])
		var p_start: Vector3 = _settlement_positions.get(ha, Vector3.ZERO) as Vector3
		var p_end: Vector3 = _settlement_positions.get(hb, Vector3.ZERO) as Vector3
		var segs: int = clampi(int(ceilf(p_start.distance_to(p_end) / ROAD_SAMPLE_STEP_M)), 24, 128)
		var prev_seg_pt := Vector3.ZERO
		for i: int in range(segs + 1):
			if i == 0 and not raw_pts.is_empty():
				continue
			var t_v: float = lerpf(start_t, 1.0, float(i) / float(segs))
			var pt: Vector3 = eval_catmull_rom_road(ha, hb, t_v)
			if ha != "frostgate" and hb != "frostgate":
				var to_fg := Vector2(pt.x - fg_pos.x, pt.z - fg_pos.z)
				if to_fg.length() < 2.4 and to_fg.length() > 0.01:
					var push_v: Vector2 = to_fg.normalized() * 2.45
					pt.x = fg_pos.x + push_v.x
					pt.z = fg_pos.z + push_v.y
					pt.y = maxf(0.24, _sample_y(pt.x, pt.z)) + ROAD_Y_OFFSET_M
			if i > 0:
				pt = clamp_to_passable_slope(prev_seg_pt, pt, MAX_PASSABLE_SLOPE_DEG)
			prev_seg_pt = pt
			raw_pts.append(pt)
	if raw_pts.size() < 2:
		return

	var w: float = 0.064
	var land_col := Color(0.86, 0.72, 0.38, 0.86)
	var sea_col := Color(0.36, 0.64, 0.88, 0.82)
	var surface_started: bool = false
	for i: int in range(raw_pts.size() - 1):
		# Dotted brass/parchment cadence on land, dashed blue on sea lanes
		if (i % 3) == 2:
			continue
		var p0: Vector3 = raw_pts[i] + Vector3(0.0, 0.12, 0.0)
		var p1: Vector3 = raw_pts[i + 1] + Vector3(0.0, 0.12, 0.0)
		var is_sea_seg: bool = _is_ocean(p0.lerp(p1, 0.5))
		var fwd: Vector3 = p1 - p0
		fwd.y = 0.0
		if fwd.length_squared() < 0.0001:
			continue
		if not surface_started:
			_march_line_mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
			surface_started = true
		var side: Vector3 = Vector3(-fwd.z, 0.0, fwd.x).normalized() * w
		var seg_col: Color = sea_col if is_sea_seg else land_col
		_march_line_mesh.surface_set_color(seg_col); _march_line_mesh.surface_add_vertex(p0 - side)
		_march_line_mesh.surface_set_color(seg_col); _march_line_mesh.surface_add_vertex(p1 + side)
		_march_line_mesh.surface_set_color(seg_col); _march_line_mesh.surface_add_vertex(p0 + side)
		_march_line_mesh.surface_set_color(seg_col); _march_line_mesh.surface_add_vertex(p0 - side)
		_march_line_mesh.surface_set_color(seg_col); _march_line_mesh.surface_add_vertex(p1 - side)
		_march_line_mesh.surface_set_color(seg_col); _march_line_mesh.surface_add_vertex(p1 + side)
	if surface_started:
		_march_line_mesh.surface_end()
		_active_route_mesh_count = 1
