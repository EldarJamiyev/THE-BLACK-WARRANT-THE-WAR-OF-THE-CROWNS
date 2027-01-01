class_name Tavern3D
extends Node3D
## Tavern3D — Walkable Candlelit Medieval Tavern Scene (Zero Primitive Meshes).
## Hosts live EldarController, solid collision, rigged patron/keeper NPCs, sculpted props,
## [E] interactables (hire/merc/ransom/board game/exit), tavern_crowd ambience & KeepReverb.

const _VolumetricBeamsScript := preload("res://src/visuals/volumetric_beam_director.gd")

signal scene_completed(result: Dictionary)
signal exit_requested(reason: String)
signal companion_hired(companion_id: String, cost_sm: int)
signal board_game_finished(won: bool, wager_delta: int)

const BOARD_SIZE: int = 9

var settlement_id: String = "blackthorne_keep"
var biome: String = "nordic_stone"
var active: bool = false
var eldar: EldarController = null
var hireable_companions: Array[Dictionary] = []
var mercenary_offers: Array[Dictionary] = []
var ransom_offers: Array[Dictionary] = []
var board_active: bool = false
var board_wager_sm: int = 40
var board_cells: Array[int] = []
var board_turns: int = 0
var board_last_winner: int = 0

var _built: bool = false
var _camera: Camera3D = null
var _hearth_light: OmniLight3D = null
var _fire_particles: GPUParticles3D = null
var _campaign_state: Node = null
var _wall_mat: StandardMaterial3D = null
var _floor_mat: StandardMaterial3D = null
var _oak_mat: StandardMaterial3D = null
var _npcs: Array[CourtNPC] = []
var _interactables: Array[KeepInteractable] = []

func _ready() -> void:
	_cache_autoloads()
	if not _built:
		_build_tavern_geometry()
	_populate_tavern_roster()
	visible = false
	_set_collision_enabled(false)

func _cache_autoloads() -> void:
	if is_inside_tree() and _campaign_state == null:
		_campaign_state = get_tree().root.get_node_or_null("CampaignState")

func setup_for_settlement(p_settlement_id: String, p_biome: String = "nordic_stone") -> void:
	settlement_id = p_settlement_id if not p_settlement_id.is_empty() else "blackthorne_keep"
	biome = p_biome.to_lower() if not p_biome.is_empty() else "nordic_stone"
	_cache_autoloads()
	if not _built:
		_build_tavern_geometry()
	_apply_biome_palette()
	_populate_tavern_roster()

func enter_scene() -> void:
	active = true; visible = true
	_set_collision_enabled(true)
	if _fire_particles != null:
		_fire_particles.emitting = true
	if eldar != null and is_instance_valid(eldar):
		eldar.position = Vector3(0.0, 0.02, 4.4)
		eldar.active_control = true
		if DisplayServer.get_name() != "headless":
			eldar.set_keep_mouse_captured(true)
		if eldar.camera != null:
			eldar.camera.make_current()
	elif _camera != null:
		_camera.make_current()
	AudioManager.play_ambience_slot("tavern_crowd", 1.2)

func exit_scene(reason: String = "depart") -> void:
	active = false; visible = false
	_set_collision_enabled(false)
	if _fire_particles != null:
		_fire_particles.emitting = false
	if eldar != null and is_instance_valid(eldar):
		eldar.active_control = false
		if DisplayServer.get_name() != "headless":
			eldar.set_keep_mouse_captured(false)
	exit_requested.emit(reason)
	scene_completed.emit({
		"scene": "tavern_3d", "settlement_id": settlement_id, "biome": biome,
		"reason": reason, "board_last_winner": board_last_winner,
	})

func _set_collision_enabled(enabled: bool) -> void:
	for ch: Node in get_children():
		if ch is StaticBody3D:
			var sb: StaticBody3D = ch as StaticBody3D
			if sb is CourtNPC:
				sb.collision_layer = ((1 << 2) | (1 << 5)) if enabled else 0
			elif sb is KeepInteractable:
				sb.collision_layer = (1 << 5) if enabled else 0
			else:
				sb.collision_layer = 1 if enabled else 0

func get_interactable_count() -> int:
	return _interactables.size()

func get_npc_count() -> int:
	return _npcs.size()

func _populate_tavern_roster() -> void:
	var h: int = abs(settlement_id.hash())
	var traits_pool: Array[String] = ["Scout", "Quartermaster", "Surgeon", "Engineer", "Duelist"]
	var names_pool: Array[String] = ["Branwell Cole", "Tamsin Mercer", "Orin Ashworth", "Kestrel Vance", "Maren Holt"]
	hireable_companions.clear()
	for i: int in range(3):
		var pick: int = (h + i * 2) % names_pool.size()
		hireable_companions.append({
			"id": "%s_comp_%d" % [settlement_id, i], "name": names_pool[pick],
			"specialty": traits_pool[(h + i) % traits_pool.size()],
			"cost_sm": 220 + ((h + i * 37) % 140), "hired": false,
		})
	mercenary_offers = [
		{ "id": "merc_spears", "name": "Free-Company Halberdiers", "count": 12, "cost_per_man": 18 },
		{ "id": "merc_crossbows", "name": "Border Arbalests", "count": 8, "cost_per_man": 24 },
	]
	ransom_offers = [
		{ "id": "prisoner_raider_01", "name": "Captured Pass Raider", "value_sm": 95, "ransomed": false },
		{ "id": "prisoner_knight_01", "name": "Hired Banner Sellsword", "value_sm": 210, "ransomed": false },
	]

func hire_companion(comp_id: String) -> Dictionary:
	_cache_autoloads()
	for rec: Dictionary in hireable_companions:
		if str(rec.get("id", "")) == comp_id and not bool(rec.get("hired", false)):
			var cost: int = int(rec.get("cost_sm", 250))
			if _campaign_state != null:
				var gold: int = int(_campaign_state.get("treasury_sm"))
				if gold < cost:
					return { "ok": false, "reason": "insufficient_silver", "cost_sm": cost }
				_campaign_state.set("treasury_sm", gold - cost)
			rec["hired"] = true
			companion_hired.emit(comp_id, cost)
			return { "ok": true, "companion": rec.duplicate(), "cost_sm": cost }
	return { "ok": false, "reason": "not_found_or_hired" }

func hire_mercenary_squad(squad_id: String, count: int) -> Dictionary:
	_cache_autoloads()
	for offer: Dictionary in mercenary_offers:
		if str(offer.get("id", "")) == squad_id:
			var avail: int = int(offer.get("count", 0))
			var take: int = clampi(count, 0, avail)
			if take <= 0:
				return { "ok": false, "reason": "sold_out" }
			var total_cost: int = take * int(offer.get("cost_per_man", 20))
			if _campaign_state != null:
				var gold: int = int(_campaign_state.get("treasury_sm"))
				if gold < total_cost:
					return { "ok": false, "reason": "insufficient_silver", "cost_sm": total_cost }
				_campaign_state.set("treasury_sm", gold - total_cost)
				_campaign_state.set("black_banner_active", int(_campaign_state.get("black_banner_active")) + take)
			offer["count"] = avail - take
			return { "ok": true, "hired": take, "cost_sm": total_cost }
	return { "ok": false, "reason": "invalid_squad" }

func ransom_prisoner(prisoner_id: String) -> Dictionary:
	_cache_autoloads()
	for rec: Dictionary in ransom_offers:
		if str(rec.get("id", "")) == prisoner_id and not bool(rec.get("ransomed", false)):
			var val: int = int(rec.get("value_sm", 100))
			rec["ransomed"] = true
			if _campaign_state != null:
				_campaign_state.set("treasury_sm", int(_campaign_state.get("treasury_sm")) + val)
			return { "ok": true, "silver_received": val, "prisoner_id": prisoner_id }
	return { "ok": false, "reason": "not_found_or_ransomed" }

func start_board_game(wager_sm: int = 40) -> Dictionary:
	board_active = true; board_wager_sm = maxi(10, wager_sm)
	board_cells = [0, 0, 0, 0, 0, 0, 0, 0, 0]; board_turns = 0; board_last_winner = 0
	return { "active": true, "wager_sm": board_wager_sm, "cells": board_cells.duplicate() }

func play_board_move(slot_idx: int) -> Dictionary:
	if not board_active or slot_idx < 0 or slot_idx >= BOARD_SIZE or board_cells[slot_idx] != 0:
		return { "ok": false, "active": board_active, "cells": board_cells.duplicate() }
	board_cells[slot_idx] = 1; board_turns += 1
	var win: int = _check_board_winner()
	if win == 1:
		return _finish_board_game(1)
	if _is_board_full():
		return _finish_board_game(0)
	var ai_slot: int = _pick_ai_board_slot()
	if ai_slot >= 0:
		board_cells[ai_slot] = 2; board_turns += 1
	win = _check_board_winner()
	if win != 0 or _is_board_full():
		return _finish_board_game(win)
	return { "ok": true, "active": true, "ai_move": ai_slot, "cells": board_cells.duplicate() }

func _pick_ai_board_slot() -> int:
	if board_cells[4] == 0:
		return 4
	for i: int in [0, 2, 6, 8, 1, 3, 5, 7]:
		if board_cells[i] == 0:
			return i
	return -1

func _is_board_full() -> bool:
	for c: int in board_cells:
		if c == 0:
			return false
	return true

func _check_board_winner() -> int:
	for ln_v: Variant in [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]:
		var ln: Array = ln_v as Array
		var a: int = board_cells[int(ln[0])]
		if a != 0 and a == board_cells[int(ln[1])] and a == board_cells[int(ln[2])]:
			return a
	return 0

func _finish_board_game(winner: int) -> Dictionary:
	board_active = false; board_last_winner = winner
	var delta_sm: int = board_wager_sm if winner == 1 else (-board_wager_sm if winner == 2 else 0)
	if _campaign_state != null and delta_sm != 0:
		_campaign_state.set("treasury_sm", maxi(0, int(_campaign_state.get("treasury_sm")) + delta_sm))
	board_game_finished.emit(winner == 1, delta_sm)
	return { "ok": true, "active": false, "winner": winner, "wager_delta": delta_sm, "cells": board_cells.duplicate() }

func _build_tavern_geometry() -> void:
	_built = true
	_wall_mat = StandardMaterial3D.new(); _wall_mat.albedo_color = Color(0.24, 0.21, 0.19); _wall_mat.roughness = 0.88
	_floor_mat = StandardMaterial3D.new(); _floor_mat.albedo_color = Color(0.22, 0.16, 0.11); _floor_mat.roughness = 0.82
	_oak_mat = StandardMaterial3D.new(); _oak_mat.albedo_color = Color(0.28, 0.18, 0.10); _oak_mat.roughness = 0.76
	_add_solid_slab("TavernFloorBody", Vector3(0.0, -0.1, 0.0), Vector3(14.0, 0.2, 12.0), _floor_mat)
	_add_solid_slab("TavernNorthWall", Vector3(0.0, 2.6, -5.9), Vector3(14.0, 5.2, 0.45), _wall_mat)
	_add_solid_slab("TavernWestWall", Vector3(-6.9, 2.6, 0.0), Vector3(0.45, 5.2, 12.0), _wall_mat)
	_add_solid_slab("TavernEastWall", Vector3(6.9, 2.6, 0.0), Vector3(0.45, 5.2, 12.0), _wall_mat)
	_add_solid_slab("TavernCeiling", Vector3(0.0, 5.2, 0.0), Vector3(14.4, 0.35, 12.4), _wall_mat)

	var prop_st := SurfaceTool.new(); prop_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	_append_slab(prop_st, Vector3(-3.8, 0.55, -3.8), Vector3(4.2, 1.1, 0.95))
	_append_slab(prop_st, Vector3(3.4, 1.4, -5.4), Vector3(2.8, 2.8, 0.9))
	for tz: float in [-1.0, 2.2]:
		_append_slab(prop_st, Vector3(-2.6, 0.78, tz), Vector3(2.2, 0.12, 1.1))
		_append_slab(prop_st, Vector3(2.6, 0.78, tz), Vector3(2.2, 0.12, 1.1))
	for rx: float in [-4.5, 0.0, 4.5]:
		_append_slab(prop_st, Vector3(rx, 4.6, 0.0), Vector3(0.32, 0.42, 11.6))
	var props_mi := MeshInstance3D.new(); props_mi.name = "TavernFurnitureArrayMesh"
	props_mi.mesh = prop_st.commit(); props_mi.material_override = _oak_mat; add_child(props_mi)

	for pr_spec: Array in [
		["res://assets/models/props/prop_barrel/prop_barrel.gltf", Vector3(-5.8, 0.0, -4.6), 1.0],
		["res://assets_3d/keep/hall_bench.glb", Vector3(-2.6, 0.0, 0.1), 0.9],
		["res://assets_3d/keep/hall_chair.glb", Vector3(2.6, 0.0, -0.1), 0.9],
	]:
		var pr: Node3D = WeaponSocketRig.load_glb_instance(str(pr_spec[0]))
		if pr != null:
			pr.position = pr_spec[1] as Vector3; pr.scale = Vector3.ONE * float(pr_spec[2]); add_child(pr)

	_hearth_light = OmniLight3D.new(); _hearth_light.light_color = Color(1.0, 0.62, 0.28)
	_hearth_light.light_energy = 3.2; _hearth_light.omni_range = 14.0; _hearth_light.position = Vector3(3.4, 1.5, -4.6); add_child(_hearth_light)
	var beams: Node3D = _VolumetricBeamsScript.new(); add_child(beams)
	beams.call("add_lantern_cone", Transform3D(Basis.IDENTITY, Vector3(3.4, 3.4, -4.6)), Color(1.0, 0.66, 0.30), 3.8, 1.85)
	beams.call("add_lantern_cone", Transform3D(Basis.IDENTITY, Vector3(-3.2, 4.1, -3.5)), Color(1.0, 0.78, 0.44), 4.2, 1.55)
	_fire_particles = GPUParticles3D.new(); _fire_particles.name = "TavernHearthFireFX"
	_fire_particles.position = Vector3(3.4, 0.65, -4.9); _fire_particles.amount = 18; _fire_particles.lifetime = 0.7; _fire_particles.emitting = false
	var pm := ParticleProcessMaterial.new(); pm.direction = Vector3.UP; pm.spread = 14.0
	pm.initial_velocity_min = 0.5; pm.initial_velocity_max = 1.1; pm.gravity = Vector3(0.0, 0.2, 0.0); _fire_particles.process_material = pm
	var fq := QuadMesh.new(); fq.size = Vector2(0.18, 0.34)
	var fmat := StandardMaterial3D.new(); fmat.albedo_color = Color(1.0, 0.56, 0.16, 0.78)
	fmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; fmat.billboard_mode = BaseMaterial3D.BILLBOARD_FIXED_Y
	fmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; fq.material = fmat; _fire_particles.draw_pass_1 = fq; add_child(_fire_particles)

	eldar = EldarController.new(); eldar.name = "TavernEldar3D"; eldar.position = Vector3(0.0, 0.02, 4.4); eldar.active_control = false; add_child(eldar)
	for n_spec: Array in [
		["tavian_rusk", "Innkeeper", "Tavern Host", Vector3(-3.8, 0.0, -4.7), 0.0],
		["mistress_elowen", "Companion Broker", "Guild Agent", Vector3(2.6, 0.0, -1.9), -18.0],
		["torren_reed", "Free Captain", "Mercenary Broker", Vector3(-2.6, 0.0, 1.3), 24.0],
	]:
		var npc := CourtNPC.new(); npc.name = "TavernNPC_" + str(n_spec[0])
		npc.position = n_spec[3] as Vector3; npc.rotation_degrees.y = float(n_spec[4]); add_child(npc)
		npc.setup_npc(str(n_spec[0]), str(n_spec[1]), str(n_spec[2]), Vault.get_character_glb(str(n_spec[0])), "", &"none", Color.WHITE, &"sculpted")
		_npcs.append(npc)

	_add_interact("TavernHireInteract", Vector3(2.6, 1.0, -1.0), Vector3(2.2, 2.0, 1.6), "Hire Companion or Ransom Prisoner", func(_p: Node) -> void:
		if not hireable_companions.is_empty():
			hire_companion(str(hireable_companions[0]["id"]))
	)
	_add_interact("TavernMercInteract", Vector3(-3.8, 1.0, -2.8), Vector3(2.4, 2.0, 1.6), "Recruit Free-Company Mercenaries", func(_p: Node) -> void:
		hire_mercenary_squad("merc_spears", 2)
	)
	_add_interact("TavernBoardInteract", Vector3(2.6, 0.9, 2.2), Vector3(2.2, 1.8, 1.6), "Play Nine-Stones Strategy Board", func(_p: Node) -> void:
		start_board_game(40)
	)
	_add_interact("TavernExitInteract", Vector3(0.0, 1.0, 5.2), Vector3(2.8, 2.2, 1.4), "Step Outside Tavern", func(_p: Node) -> void:
		exit_scene("door")
	)

	var rev_area := Area3D.new(); rev_area.audio_bus_override = true; rev_area.audio_bus_name = &"KeepReverb"
	var rcol := CollisionShape3D.new(); var rbox := BoxShape3D.new(); rbox.size = Vector3(14.0, 5.2, 12.0)
	rcol.shape = rbox; rcol.position = Vector3(0.0, 2.6, 0.0); rev_area.add_child(rcol); add_child(rev_area)
	_camera = Camera3D.new(); _camera.fov = 52.0
	_camera.look_at_from_position(Vector3(0.0, 2.35, 5.2), Vector3(0.0, 1.2, -3.6), Vector3.UP); add_child(_camera)

func _add_interact(n: String, pos: Vector3, sz: Vector3, label_text: String, cb: Callable) -> void:
	var body := KeepInteractable.new(); body.name = n; body.position = pos; body.configure(label_text, cb, 2.5, 0.72)
	var col := CollisionShape3D.new(); var b := BoxShape3D.new(); b.size = sz; col.shape = b; body.add_child(col)
	add_child(body); _interactables.append(body)

func _add_solid_slab(n: String, pos: Vector3, sz: Vector3, mat: Material) -> void:
	var body := StaticBody3D.new(); body.name = n; body.collision_layer = 1; body.position = pos
	var col := CollisionShape3D.new(); var b := BoxShape3D.new(); b.size = sz; col.shape = b; body.add_child(col)
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); _append_slab(st, Vector3.ZERO, sz)
	var mi := MeshInstance3D.new(); mi.mesh = st.commit(); mi.material_override = mat; body.add_child(mi); add_child(body)

func _apply_biome_palette() -> void:
	if _wall_mat == null or _oak_mat == null:
		return
	if biome.contains("snow") or biome.contains("nordic"):
		_wall_mat.albedo_color = Color(0.24, 0.26, 0.30); _oak_mat.albedo_color = Color(0.26, 0.17, 0.10)
	elif biome.contains("steppe"):
		_wall_mat.albedo_color = Color(0.32, 0.24, 0.17); _oak_mat.albedo_color = Color(0.36, 0.22, 0.12)
	elif biome.contains("forest"):
		_wall_mat.albedo_color = Color(0.20, 0.22, 0.18); _oak_mat.albedo_color = Color(0.24, 0.15, 0.09)
	else:
		_wall_mat.albedo_color = Color(0.26, 0.23, 0.20); _oak_mat.albedo_color = Color(0.30, 0.19, 0.11)

func _append_slab(st: SurfaceTool, center: Vector3, sz: Vector3) -> void:
	var hx: float = sz.x * 0.5; var hy: float = sz.y * 0.5; var hz: float = sz.z * 0.5
	for f_v: Variant in [
		[Vector3.UP, Vector3(-hx,hy,-hz), Vector3(hx,hy,-hz), Vector3(hx,hy,hz), Vector3(-hx,hy,hz)],
		[Vector3.DOWN, Vector3(-hx,-hy,hz), Vector3(hx,-hy,hz), Vector3(hx,-hy,-hz), Vector3(-hx,-hy,-hz)],
		[Vector3.BACK, Vector3(-hx,-hy,hz), Vector3(-hx,hy,hz), Vector3(hx,hy,hz), Vector3(hx,-hy,hz)],
		[Vector3.FORWARD, Vector3(hx,-hy,-hz), Vector3(hx,hy,-hz), Vector3(-hx,hy,-hz), Vector3(-hx,-hy,-hz)],
		[Vector3.RIGHT, Vector3(hx,-hy,hz), Vector3(hx,hy,hz), Vector3(hx,hy,-hz), Vector3(hx,-hy,-hz)],
		[Vector3.LEFT, Vector3(-hx,-hy,-hz), Vector3(-hx,hy,-hz), Vector3(-hx,hy,hz), Vector3(-hx,-hy,hz)],
	]:
		var f: Array = f_v as Array; var n: Vector3 = f[0] as Vector3
		var p0: Vector3 = center + (f[1] as Vector3); var p1: Vector3 = center + (f[2] as Vector3)
		var p2: Vector3 = center + (f[3] as Vector3); var p3: Vector3 = center + (f[4] as Vector3)
		st.set_normal(n); st.set_uv(Vector2(0,0)); st.add_vertex(p0); st.set_normal(n); st.set_uv(Vector2(1,0)); st.add_vertex(p1); st.set_normal(n); st.set_uv(Vector2(1,1)); st.add_vertex(p2)
		st.set_normal(n); st.set_uv(Vector2(0,0)); st.add_vertex(p0); st.set_normal(n); st.set_uv(Vector2(1,1)); st.add_vertex(p2); st.set_normal(n); st.set_uv(Vector2(0,1)); st.add_vertex(p3)
