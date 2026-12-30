class_name WorldPartySim
extends Node3D
## WorldPartySim — 56+ deterministic, SAVE_VERSION=6 persisted autonomous AI world parties
## across all 13 polities with Patrol/TradeRoute/PursueWeaker/FleeStronger/InterceptPlayer/ResupplyAtTown FSM,
## rendered via batched MultiMeshInstance3D (minimal draw calls for >= 60 FPS).

signal encounter_prompt_requested(party_info: Dictionary)

const FSM_PATROL: String = "Patrol"
const FSM_TRADE: String = "TradeRoute"
const FSM_PURSUE: String = "PursueWeaker"
const FSM_FLEE: String = "FleeStronger"
const FSM_INTERCEPT: String = "InterceptPlayer"
const FSM_RESUPPLY: String = "ResupplyAtTown"

const WORLD_W: float = 320.0
const WORLD_H: float = 160.0
const TARGET_PARTY_COUNT: int = 58
const ENCOUNTER_RADIUS: float = 2.6

var parties: Array = []
var _settlement_positions: Dictionary = {}
var _height_sampler: Callable
var _warband_mmi: MultiMeshInstance3D = null
var _caravan_mmi: MultiMeshInstance3D = null
var _banner_mmi: MultiMeshInstance3D = null
var _warband_indices: Array[int] = []
var _caravan_indices: Array[int] = []
var _settlement_ids: Array[String] = []
var _dirty_batches: bool = true
var _snapshot_accum: float = 0.0
var completed_caravan_runs: int = 0

func setup(settlement_positions: Dictionary, height_sampler: Callable) -> void:
	_settlement_positions = settlement_positions
	_height_sampler = height_sampler
	_settlement_ids.clear()
	for sid_v: Variant in _settlement_positions.keys():
		_settlement_ids.append(str(sid_v))
	_settlement_ids.sort()
	_build_multimesh_renderers()
	if not CampaignState.world_parties_state.is_empty():
		deserialize_parties(CampaignState.world_parties_state)
	else:
		_spawn_deterministic_parties()
	_sync_halvar_party_state()
	_sync_multimesh_transforms()
	_snapshot_campaign_parties()

func _snapshot_campaign_parties() -> void:
	CampaignState.world_parties_state = serialize_parties()

func _extract_sculpted_mesh(glb_path: String) -> Mesh:
	var inst: Node3D = WeaponSocketRig.load_glb_instance(glb_path)
	if inst == null:
		return null
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var added: bool = false
	var stack: Array[Array] = [[inst, Transform3D.IDENTITY]]
	while not stack.is_empty():
		var item: Array = stack.pop_back() as Array
		var cur: Node = item[0] as Node
		var pxf: Transform3D = item[1] as Transform3D
		var cxf: Transform3D = pxf * (cur as Node3D).transform if cur is Node3D else pxf
		if cur is MeshInstance3D and (cur as MeshInstance3D).mesh != null:
			var m: Mesh = (cur as MeshInstance3D).mesh
			for s_i: int in range(m.get_surface_count()):
				st.append_from(m, s_i, cxf)
				added = true
		for ch: Node in cur.get_children():
			stack.append([ch, cxf])
	inst.free()
	if not added:
		return null
	return st.commit()

func _build_multimesh_renderers() -> void:
	# Zero coded primitives! Render every AI warband & caravan using real sculpted GLB meshes + faction heraldic banners!
	var rider_mesh: Mesh = _extract_sculpted_mesh("res://assets_3d/parties/mounted_eldar_mortuus.glb")
	var cart_mesh: Mesh = _extract_sculpted_mesh("res://assets_3d/props/medieval_cart.glb")
	var banner_mesh: Mesh = _extract_sculpted_mesh("res://assets_3d/settlements/tabletop_war_banner.glb")
	if rider_mesh == null:
		rider_mesh = banner_mesh
	if cart_mesh == null:
		cart_mesh = rider_mesh

	var wb_mm := MultiMesh.new()
	wb_mm.transform_format = MultiMesh.TRANSFORM_3D
	wb_mm.use_colors = true
	wb_mm.mesh = rider_mesh
	_warband_mmi = MultiMeshInstance3D.new()
	_warband_mmi.name = "WorldPartiesWarbandMMI"
	_warband_mmi.multimesh = wb_mm
	_warband_mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var wb_mat: StandardMaterial3D = Vault.make_pbr_material("forged_steel", Color(0.86, 0.84, 0.80), Vector3(1.0, 1.0, 1.0), false, 0.62, 0.28)
	wb_mat.vertex_color_use_as_albedo = true
	_warband_mmi.material_override = wb_mat
	add_child(_warband_mmi)

	var cv_mm := MultiMesh.new()
	cv_mm.transform_format = MultiMesh.TRANSFORM_3D
	cv_mm.use_colors = true
	cv_mm.mesh = cart_mesh
	_caravan_mmi = MultiMeshInstance3D.new()
	_caravan_mmi.name = "WorldPartiesCaravanMMI"
	_caravan_mmi.multimesh = cv_mm
	_caravan_mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var cv_mat: StandardMaterial3D = Vault.make_pbr_material("dark_oak", Color(0.84, 0.74, 0.56), Vector3(1.0, 1.0, 1.0), false, 0.86, 0.05)
	cv_mat.vertex_color_use_as_albedo = true
	_caravan_mmi.material_override = cv_mat
	add_child(_caravan_mmi)

	if banner_mesh != null:
		var bn_mm := MultiMesh.new()
		bn_mm.transform_format = MultiMesh.TRANSFORM_3D
		bn_mm.use_colors = true
		bn_mm.mesh = banner_mesh
		_banner_mmi = MultiMeshInstance3D.new()
		_banner_mmi.name = "WorldPartiesBannerMMI"
		_banner_mmi.multimesh = bn_mm
		_banner_mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		var bn_mat := StandardMaterial3D.new()
		bn_mat.vertex_color_use_as_albedo = true
		bn_mat.roughness = 0.76
		bn_mat.metallic = 0.12
		_banner_mmi.material_override = bn_mat
		add_child(_banner_mmi)

func _pick_settlement(seed_idx: int) -> String:
	if _settlement_ids.is_empty():
		return "blackthorne_keep"
	return _settlement_ids[absi(seed_idx) % _settlement_ids.size()]

func _biome_for_pos(wp: Vector3) -> String:
	if wp.z < -26.0:
		return "steppe"
	if wp.y > 3.6:
		return "forest"
	return "greybridge"

func _spawn_deterministic_parties() -> void:
	parties.clear()
	var rng := RandomNumberGenerator.new()
	rng.seed = 20261227

	var polity_rosters: Array[Dictionary] = [
		{"faction": "garamov_domain", "label": "Garam Border Patrol", "hostile": false, "role": FSM_PATROL, "base_str": 55},
		{"faction": "ashen", "label": "Ashen Legion Vanguard", "hostile": true, "role": FSM_PATROL, "base_str": 95},
		{"faction": "eastern_steppe", "label": "Steppe Rider Host", "hostile": true, "role": FSM_PURSUE, "base_str": 80},
		{"faction": "avarra", "label": "Avarra Free Company", "hostile": false, "role": FSM_PATROL, "base_str": 65},
		{"faction": "ordel", "label": "Ordel Marcher Guard", "hostile": false, "role": FSM_PATROL, "base_str": 60},
		{"faction": "skeld", "label": "Skeld Coastal Levy", "hostile": false, "role": FSM_PATROL, "base_str": 58},
		{"faction": "thornwald", "label": "Thornwald Foresters", "hostile": false, "role": FSM_PATROL, "base_str": 52},
		{"faction": "goldmere", "label": "Goldmere Grain Convoy", "hostile": false, "role": FSM_TRADE, "base_str": 28},
		{"faction": "valedorn", "label": "Crownlands Supply Train", "hostile": false, "role": FSM_TRADE, "base_str": 36}
	]

	# One independent, fifteen-person band on the established outer Wolfhaven–Rimegard corridor.
	var named_raiders: Array[Dictionary] = [
		{
			"id": "raider_halvar_garamov",
			"name": "The Unpardoned — Halvar Garamov",
			"faction": "unpardoned",
			"strength": 15,
			"member_count": 15,
			"independent_actor": true,
			"hunt_target_id": "bastian_harrow",
			"domain_border_oath": true,
			"domain_entry_permit": false,
			"operational_status": "shadow_watch",
			"disposition": "neutral",
			"is_hostile": false,
			"fsm": FSM_PATROL,
			"from_id": "wolfhaven",
			"to_id": "rimegard",
			"progress": 0.35,
			"speed": 0.082,
			"kind": "warband"
		}
	]

	for nr: Dictionary in named_raiders:
		var fp: Vector3 = _settlement_positions.get(str(nr["from_id"]), Vector3.ZERO) as Vector3
		var tp: Vector3 = _settlement_positions.get(str(nr["to_id"]), Vector3.ZERO) as Vector3
		var wp: Vector3 = fp.lerp(tp, float(nr["progress"]))
		nr["world_pos"] = wp
		nr["biome_id"] = _biome_for_pos(wp)
		nr["cooldown"] = 0.0
		parties.append(nr)

	var idx: int = 0
	while parties.size() < TARGET_PARTY_COUNT:
		var tpl: Dictionary = polity_rosters[idx % polity_rosters.size()]
		var from_id: String = _pick_settlement(idx * 3 + 1)
		var to_id: String = _pick_settlement(idx * 7 + 5)
		if from_id == to_id:
			to_id = _pick_settlement(idx * 11 + 9)
		var prog: float = rng.randf_range(0.05, 0.95)
		var fp: Vector3 = _settlement_positions.get(from_id, Vector3.ZERO) as Vector3
		var tp: Vector3 = _settlement_positions.get(to_id, Vector3.ZERO) as Vector3
		var wp: Vector3 = fp.lerp(tp, prog)
		var is_trade: bool = (str(tpl["role"]) == FSM_TRADE)
		var is_hostile: bool = bool(tpl["hostile"])
		var rec: Dictionary = {
			"id": "wp_%02d_%s" % [idx, str(tpl["faction"])],
			"name": "%s #%d" % [str(tpl["label"]), idx + 1],
			"faction": str(tpl["faction"]),
			"strength": maxi(18, int(tpl["base_str"]) + rng.randi_range(-12, 24)),
			"disposition": "hostile" if is_hostile else ("neutral" if is_trade else "friendly"),
			"is_hostile": is_hostile,
			"fsm": str(tpl["role"]),
			"from_id": from_id,
			"to_id": to_id,
			"progress": prog,
			"speed": rng.randf_range(0.022, 0.048),
			"kind": "caravan" if is_trade else "warband",
			"world_pos": wp,
			"biome_id": _biome_for_pos(wp),
			"cooldown": 0.0
		}
		parties.append(rec)
		idx += 1
	_rebuild_batch_indices()

func _rebuild_batch_indices() -> void:
	_warband_indices.clear()
	_caravan_indices.clear()
	for i: int in range(parties.size()):
		var p: Dictionary = parties[i] as Dictionary
		if str(p.get("kind", "warband")) == "caravan":
			_caravan_indices.append(i)
		else:
			_warband_indices.append(i)
	if _warband_mmi != null and _warband_mmi.multimesh != null:
		_warband_mmi.multimesh.instance_count = _warband_indices.size()
	if _caravan_mmi != null and _caravan_mmi.multimesh != null:
		_caravan_mmi.multimesh.instance_count = _caravan_indices.size()
	if _banner_mmi != null and _banner_mmi.multimesh != null:
		_banner_mmi.multimesh.instance_count = parties.size()
	_dirty_batches = true

func _sample_y(wx: float, wz: float) -> float:
	if _height_sampler.is_valid():
		var u: float = clampf(wx / WORLD_W + 0.5, 0.0, 1.0)
		var v: float = clampf(wz / WORLD_H + 0.5, 0.0, 1.0)
		return maxf(0.24, float(_height_sampler.call(u, v)))
	return 0.24

func step_simulation(delta: float, player_pos: Vector3 = Vector3.ZERO, player_active: bool = false) -> void:
	if parties.is_empty():
		return
	_sync_halvar_party_state()
	var step_dt: float = maxf(0.0, delta)
	var player_str: int = maxi(1, CampaignState.black_banner_active)
	for i: int in range(parties.size()):
		var p: Dictionary = parties[i] as Dictionary
		var cd: float = maxf(0.0, float(p.get("cooldown", 0.0)) - step_dt)
		p["cooldown"] = cd
		var from_id: String = str(p.get("from_id", ""))
		var to_id: String = str(p.get("to_id", ""))
		if not _settlement_positions.has(from_id) or not _settlement_positions.has(to_id):
			continue
		var fp: Vector3 = _settlement_positions[from_id] as Vector3
		var tp: Vector3 = _settlement_positions[to_id] as Vector3
		var dist: float = maxf(1.0, fp.distance_to(tp))
		var spd: float = float(p.get("speed", 0.032))
		var prog: float = float(p.get("progress", 0.0))
		var p_str: int = int(p.get("strength", 40))
		var hostile: bool = bool(p.get("is_hostile", false))
		var kind: String = str(p.get("kind", "warband"))

		# Lightweight FSM transitions
		var cur_pos: Vector3 = fp.lerp(tp, prog)
		cur_pos.y = _sample_y(cur_pos.x, cur_pos.z)
		if player_active and hostile:
			var d_player: float = cur_pos.distance_to(player_pos)
			if d_player < 10.0 and p_str >= int(player_str * 0.65):
				p["fsm"] = FSM_INTERCEPT
			elif d_player < 9.0 and p_str < int(player_str * 0.5):
				p["fsm"] = FSM_FLEE
			else:
				p["fsm"] = FSM_PATROL if str(p.get("fsm", "")) != FSM_PURSUE else FSM_PURSUE
		elif kind == "caravan":
			p["fsm"] = FSM_TRADE

		var adv: float = (spd * 12.0 * step_dt) / dist
		prog += adv
		if prog >= 1.0:
			prog = 0.0
			# Swap endpoints cleanly so zero parties ever stall or get stuck
			var old_to: String = to_id
			p["from_id"] = old_to
			p["to_id"] = from_id
			if kind == "caravan":
				completed_caravan_runs += 1
				if CampaignState != null and CampaignState.economy_sim != null:
					CampaignState.economy_sim.record_caravan_delivery(from_id, old_to, "grain", 6)
			if p_str < 22:
				p["fsm"] = FSM_RESUPPLY
				p["strength"] = p_str + 8
		p["progress"] = prog
		var wp: Vector3 = fp.lerp(tp, prog)
		wp.y = _sample_y(wp.x, wp.z)
		p["world_pos"] = wp
		p["biome_id"] = _biome_for_pos(wp)

		if player_active and hostile and cd <= 0.0 and wp.distance_to(player_pos) <= ENCOUNTER_RADIUS:
			p["cooldown"] = 14.0
			encounter_prompt_requested.emit({
				"id": str(p.get("id", "")),
				"name": str(p.get("name", "Unknown Warband")),
				"faction": str(p.get("faction", "unpardoned")),
				"strength": p_str,
				"disposition": str(p.get("disposition", "hostile")),
				"biome_id": str(p.get("biome_id", "greybridge")),
				"is_hostile": true
			})
		parties[i] = p
	_dirty_batches = true
	_sync_multimesh_transforms()
	_snapshot_accum += step_dt
	if _snapshot_accum >= 1.0:
		_snapshot_accum = 0.0
		_snapshot_campaign_parties()


func _sync_halvar_party_state() -> void:
	var state: Dictionary = CampaignState.halvar_reckoning
	for party_v: Variant in parties:
		if typeof(party_v) != TYPE_DICTIONARY:
			continue
		var party: Dictionary = party_v as Dictionary
		if str(party.get("id", "")) != "raider_halvar_garamov":
			continue
		party["strength"] = int(state.get("band_fit", 15))
		party["member_count"] = 15
		party["fit_count"] = int(state.get("band_fit", 15))
		party["wounded_count"] = int(state.get("band_wounded", 0))
		party["separated_count"] = int(state.get("band_separated", 0))
		party["dead_count"] = int(state.get("band_dead", 0))
		party["halvar_wounded"] = bool(state.get("halvar_wounded", false))
		var status: String = "shadow_watch"
		if bool(state.get("halvar_wounded", false)):
			status = "wounded_recovering"
		if int(state.get("stage", 0)) >= 7:
			status = "route_selected"
		party["operational_status"] = status
		return

func _party_heading_yaw(p: Dictionary) -> float:
	var fp: Vector3 = _settlement_positions.get(str(p.get("from_id", "")), Vector3.ZERO) as Vector3
	var tp: Vector3 = _settlement_positions.get(str(p.get("to_id", "")), Vector3.FORWARD) as Vector3
	var d: Vector3 = tp - fp
	d.y = 0.0
	if d.length_squared() < 0.001:
		return 0.0
	return atan2(-d.x, -d.z)

func _sync_multimesh_transforms() -> void:
	if not _dirty_batches:
		return
	_dirty_batches = false
	if _warband_mmi != null and _warband_mmi.multimesh != null:
		var mm: MultiMesh = _warband_mmi.multimesh
		for bi: int in range(_warband_indices.size()):
			var p: Dictionary = parties[_warband_indices[bi]] as Dictionary
			var wp: Vector3 = p.get("world_pos", Vector3.ZERO) as Vector3
			var yaw: float = _party_heading_yaw(p)
			var b: Basis = Basis(Vector3.UP, yaw).scaled(Vector3.ONE * 0.14)
			mm.set_instance_transform(bi, Transform3D(b, wp + Vector3(0.0, 0.04, 0.0)))
			var col: Color = Color(0.76, 0.24, 0.20) if bool(p.get("is_hostile", false)) else Vault.get_polity_color(str(p.get("faction", "garamov_domain"))).lerp(Color(0.85, 0.82, 0.76), 0.35)
			mm.set_instance_color(bi, col)
	if _caravan_mmi != null and _caravan_mmi.multimesh != null:
		var cmm: MultiMesh = _caravan_mmi.multimesh
		for ci: int in range(_caravan_indices.size()):
			var p: Dictionary = parties[_caravan_indices[ci]] as Dictionary
			var wp: Vector3 = p.get("world_pos", Vector3.ZERO) as Vector3
			var yaw: float = _party_heading_yaw(p)
			var b: Basis = Basis(Vector3.UP, yaw).scaled(Vector3.ONE * 0.26)
			cmm.set_instance_transform(ci, Transform3D(b, wp + Vector3(0.0, 0.03, 0.0)))
			cmm.set_instance_color(ci, Color(0.84, 0.72, 0.44))
	if _banner_mmi != null and _banner_mmi.multimesh != null:
		var bmm: MultiMesh = _banner_mmi.multimesh
		for pi: int in range(parties.size()):
			var p: Dictionary = parties[pi] as Dictionary
			var wp: Vector3 = p.get("world_pos", Vector3.ZERO) as Vector3
			var yaw: float = _party_heading_yaw(p)
			var right_off: Vector3 = Basis(Vector3.UP, yaw).x * 0.26
			var b: Basis = Basis(Vector3.UP, yaw).scaled(Vector3.ONE * 0.18)
			bmm.set_instance_transform(pi, Transform3D(b, wp + right_off + Vector3(0.0, 0.06, 0.0)))
			var bcol: Color = Color(0.82, 0.18, 0.16) if bool(p.get("is_hostile", false)) else Vault.get_polity_color(str(p.get("faction", "garamov_domain")))
			bmm.set_instance_color(pi, bcol)

func remove_party_by_id(pid: String) -> bool:
	for i: int in range(parties.size()):
		var p: Dictionary = parties[i] as Dictionary
		if str(p.get("id", "")) == pid:
			parties.remove_at(i)
			_rebuild_batch_indices()
			_sync_multimesh_transforms()
			return true
	return false

func pick_nearest_party(camera: Camera3D, screen_pos: Vector2) -> Dictionary:
	if camera == null:
		return {}
	for p_var: Variant in parties:
		if typeof(p_var) != TYPE_DICTIONARY:
			continue
		var p: Dictionary = p_var as Dictionary
		var wp: Vector3 = p.get("world_pos", Vector3.ZERO) as Vector3
		if camera.is_position_behind(wp):
			continue
		var sp: Vector2 = camera.unproject_position(wp + Vector3(0.0, 0.75, 0.0))
		if sp.distance_to(screen_pos) < 32.0:
			return {
				"id": str(p.get("id", "")),
				"name": str(p.get("name", "")),
				"faction": str(p.get("faction", "")),
				"strength": int(p.get("strength", 30)),
				"disposition": str(p.get("disposition", "neutral")),
				"biome_id": str(p.get("biome_id", "greybridge")),
				"is_hostile": bool(p.get("is_hostile", false))
			}
	return {}


func _make_halvar_world_party(progress: float) -> Dictionary:
	var route_progress: float = clampf(progress, 0.05, 0.95)
	var from_pos: Vector3 = _settlement_positions.get("wolfhaven", Vector3.ZERO) as Vector3
	var to_pos: Vector3 = _settlement_positions.get("rimegard", Vector3.ZERO) as Vector3
	var world_pos: Vector3 = from_pos.lerp(to_pos, route_progress)
	return {
		"id": "raider_halvar_garamov",
		"name": "The Unpardoned — Halvar Garamov",
		"faction": "unpardoned",
		"strength": 15,
		"member_count": 15,
		"fit_count": 15,
		"wounded_count": 0,
		"separated_count": 0,
		"dead_count": 0,
		"halvar_wounded": false,
		"independent_actor": true,
		"hunt_target_id": "bastian_harrow",
		"domain_border_oath": true,
		"domain_entry_permit": false,
		"operational_status": "shadow_watch",
		"disposition": "neutral",
		"is_hostile": false,
		"fsm": FSM_PATROL,
		"from_id": "wolfhaven",
		"to_id": "rimegard",
		"progress": route_progress,
		"speed": 0.082,
		"kind": "warband",
		"biome_id": _biome_for_pos(world_pos),
		"world_pos": world_pos,
		"cooldown": 0.0
	}

func _make_legacy_freight_party(progress: float) -> Dictionary:
	var route_progress: float = clampf(1.0 - progress, 0.05, 0.95)
	var from_pos: Vector3 = _settlement_positions.get("rimegard", Vector3.ZERO) as Vector3
	var to_pos: Vector3 = _settlement_positions.get("wolfhaven", Vector3.ZERO) as Vector3
	var world_pos: Vector3 = from_pos.lerp(to_pos, route_progress)
	return {
		"id": "caravan_rimegard_freight_legacy",
		"name": "Rimegard Freight Wagon",
		"faction": "garam",
		"strength": 22,
		"disposition": "neutral",
		"is_hostile": false,
		"fsm": FSM_TRADE,
		"from_id": "rimegard",
		"to_id": "wolfhaven",
		"progress": route_progress,
		"speed": 0.065,
		"kind": "caravan",
		"biome_id": _biome_for_pos(world_pos),
		"world_pos": world_pos,
		"cooldown": 0.0
	}

func _normalize_unpardoned_markers() -> void:
	var canonical_seen: bool = false
	for idx: int in range(parties.size()):
		var record: Dictionary = parties[idx] as Dictionary
		var party_id: String = str(record.get("id", ""))
		if party_id not in ["raider_halvar_garamov", "raider_the_unpardoned"]:
			continue
		var progress: float = float(record.get("progress", 0.35))
		if not canonical_seen:
			parties[idx] = _make_halvar_world_party(progress)
			canonical_seen = true
		else:
			parties[idx] = _make_legacy_freight_party(progress)
	if not canonical_seen and parties.size() < TARGET_PARTY_COUNT:
		parties.append(_make_halvar_world_party(0.35))

func serialize_parties() -> Array:
	var out: Array = []
	for p_var: Variant in parties:
		if typeof(p_var) != TYPE_DICTIONARY:
			continue
		var p: Dictionary = p_var as Dictionary
		var wp: Vector3 = p.get("world_pos", Vector3.ZERO) as Vector3
		out.append({
			"id": str(p.get("id", "")),
			"name": str(p.get("name", "")),
			"faction": str(p.get("faction", "")),
			"strength": int(p.get("strength", 30)),
			"disposition": str(p.get("disposition", "neutral")),
			"is_hostile": bool(p.get("is_hostile", false)),
			"member_count": int(p.get("member_count", 0)),
			"fit_count": int(p.get("fit_count", 0)),
			"wounded_count": int(p.get("wounded_count", 0)),
			"separated_count": int(p.get("separated_count", 0)),
			"dead_count": int(p.get("dead_count", 0)),
			"halvar_wounded": bool(p.get("halvar_wounded", false)),
			"independent_actor": bool(p.get("independent_actor", false)),
			"hunt_target_id": str(p.get("hunt_target_id", "")),
			"domain_border_oath": bool(p.get("domain_border_oath", false)),
			"domain_entry_permit": bool(p.get("domain_entry_permit", false)),
			"operational_status": str(p.get("operational_status", "")),
			"fsm": str(p.get("fsm", FSM_PATROL)),
			"from_id": str(p.get("from_id", "")),
			"to_id": str(p.get("to_id", "")),
			"progress": float(p.get("progress", 0.0)),
			"speed": float(p.get("speed", 0.032)),
			"kind": str(p.get("kind", "warband")),
			"biome_id": str(p.get("biome_id", "greybridge")),
			"wx": wp.x,
			"wy": wp.y,
			"wz": wp.z
		})
	return out

func deserialize_parties(arr: Array) -> void:
	parties.clear()
	for v: Variant in arr:
		if typeof(v) != TYPE_DICTIONARY:
			continue
		var d: Dictionary = v as Dictionary
		var rec: Dictionary = d.duplicate(true)
		rec["world_pos"] = Vector3(float(d.get("wx", 0.0)), float(d.get("wy", 0.24)), float(d.get("wz", 0.0)))
		rec["cooldown"] = 0.0
		parties.append(rec)
	if parties.is_empty():
		_spawn_deterministic_parties()
	else:
		_normalize_unpardoned_markers()
	_sync_halvar_party_state()
	_rebuild_batch_indices()
	_sync_multimesh_transforms()
	_snapshot_campaign_parties()
