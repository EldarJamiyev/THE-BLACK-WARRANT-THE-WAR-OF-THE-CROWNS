class_name AlleySkirmish3D
extends Node3D
## AlleySkirmish3D — Walkable Cobblestone Alleyway Brawl Scene (Zero Primitive Meshes).
## Hosts live EldarController, solid collision walls, rigged rival thug NPCs, sculpted crates/barrels,
## [E] brawl/exit interactables, alley_night ambience, and boss installation API.

const _VolumetricBeamsScript := preload("res://src/visuals/volumetric_beam_director.gd")

signal scene_completed(result: Dictionary)
signal exit_requested(reason: String)
signal brawl_round_resolved(round_num: int, player_hp: float, enemy_hp: float)
signal alley_boss_installed(settlement_id: String, companion_id: String)

var settlement_id: String = "greybridge"
var biome: String = "nordic_stone"
var active: bool = false
var brawl_active: bool = false
var eldar: EldarController = null
var round_number: int = 0
var player_hp: float = 100.0
var enemy_gang_hp: float = 100.0
var enemy_thug_count: int = 3
var installed_boss_id: String = ""
var last_victory: bool = false
var passive_daily_income_sm: int = 0

var _built: bool = false
var _camera: Camera3D = null
var _wall_mat: StandardMaterial3D = null
var _cobble_mat: StandardMaterial3D = null
var _crate_mat: StandardMaterial3D = null
var _campaign_state: Node = null
var _npcs: Array[CourtNPC] = []
var _interactables: Array[KeepInteractable] = []
var _thug_anchors: Array[Vector3] = [
	Vector3(-1.4, 0.0, -3.8),
	Vector3(0.0, 0.0, -5.0),
	Vector3(1.5, 0.0, -4.1),
]

func _ready() -> void:
	_cache_autoloads()
	if not _built:
		_build_alley_geometry()
	visible = false
	_set_collision_enabled(false)

func _cache_autoloads() -> void:
	if is_inside_tree() and _campaign_state == null:
		_campaign_state = get_tree().root.get_node_or_null("CampaignState")

func setup_for_settlement(p_settlement_id: String, p_biome: String = "nordic_stone") -> void:
	settlement_id = p_settlement_id if not p_settlement_id.is_empty() else "greybridge"
	biome = p_biome.to_lower() if not p_biome.is_empty() else "nordic_stone"
	_cache_autoloads()
	if not _built:
		_build_alley_geometry()
	_apply_biome_palette()

func enter_scene() -> void:
	active = true; visible = true
	_set_collision_enabled(true)
	if eldar != null and is_instance_valid(eldar):
		eldar.position = Vector3(0.0, 0.02, 2.2)
		eldar.active_control = true
		if DisplayServer.get_name() != "headless":
			eldar.set_keep_mouse_captured(true)
		if eldar.camera != null:
			eldar.camera.make_current()
	elif _camera != null:
		_camera.make_current()
	AudioManager.play_ambience_slot("alley_night", 1.0)

func exit_scene(reason: String = "withdraw") -> void:
	active = false; visible = false; brawl_active = false
	_set_collision_enabled(false)
	if eldar != null and is_instance_valid(eldar):
		eldar.active_control = false
		if DisplayServer.get_name() != "headless":
			eldar.set_keep_mouse_captured(false)
	exit_requested.emit(reason)
	scene_completed.emit({
		"ok": true, "scene": "alley_skirmish_3d", "settlement_id": settlement_id,
		"victory": last_victory, "reason": reason,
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

func start_alley_brawl(difficulty: int = 1) -> Dictionary:
	var diff: int = clampi(difficulty, 1, 4)
	active = true; visible = true; brawl_active = true
	_set_collision_enabled(true)
	round_number = 0; player_hp = 100.0
	enemy_thug_count = 2 + diff; enemy_gang_hp = float(65 + diff * 28); last_victory = false
	AudioManager.play_ambience_slot("alley_night", 0.8)
	if _camera != null:
		_camera.make_current()
	return {
		"active": true, "settlement_id": settlement_id, "thug_count": enemy_thug_count,
		"player_hp": player_hp, "enemy_hp": enemy_gang_hp,
	}

func step_brawl_round(player_attack_dir: int = 0) -> Dictionary:
	if not brawl_active:
		return { "ok": false, "active": false }
	round_number += 1
	var dir_bonus: float = 1.25 if (player_attack_dir == (round_number % 4)) else 1.0
	enemy_gang_hp = maxf(0.0, enemy_gang_hp - 28.0 * dir_bonus)
	player_hp = maxf(0.0, player_hp - maxf(6.0, float(enemy_thug_count) * 4.5 - float(round_number) * 1.2))
	brawl_round_resolved.emit(round_number, player_hp, enemy_gang_hp)
	if enemy_gang_hp <= 0.0:
		return resolve_brawl_outcome(true)
	if player_hp <= 0.0:
		return resolve_brawl_outcome(false)
	return { "ok": true, "active": true, "round": round_number, "player_hp": player_hp, "enemy_hp": enemy_gang_hp }

func resolve_brawl_outcome(victory: bool) -> Dictionary:
	_cache_autoloads()
	brawl_active = false; active = false; visible = false; last_victory = victory
	_set_collision_enabled(false)
	if eldar != null and is_instance_valid(eldar):
		eldar.active_control = false
	var silver_delta: int = (120 + enemy_thug_count * 25) if victory else -45
	if _campaign_state != null:
		_campaign_state.set("treasury_sm", maxi(0, int(_campaign_state.get("treasury_sm")) + silver_delta))
	var res: Dictionary = {
		"ok": true, "scene": "alley_skirmish_3d", "settlement_id": settlement_id,
		"victory": victory, "rounds": round_number, "silver_delta": silver_delta, "player_hp_remaining": player_hp,
	}
	exit_requested.emit("victory" if victory else "defeat")
	scene_completed.emit(res)
	return res

func install_alley_boss(companion_id: String) -> Dictionary:
	if companion_id.strip_edges().is_empty():
		return { "ok": false, "reason": "empty_companion_id" }
	if not last_victory:
		return { "ok": false, "reason": "alley_not_cleared" }
	installed_boss_id = companion_id; passive_daily_income_sm = 38
	alley_boss_installed.emit(settlement_id, companion_id)
	return { "ok": true, "settlement_id": settlement_id, "boss_id": installed_boss_id, "daily_income_sm": passive_daily_income_sm }

func get_thug_spawn_positions() -> Array[Vector3]:
	return _thug_anchors.duplicate()

func _build_alley_geometry() -> void:
	_built = true
	_wall_mat = StandardMaterial3D.new(); _wall_mat.albedo_color = Color(0.18, 0.17, 0.19); _wall_mat.roughness = 0.90
	_cobble_mat = StandardMaterial3D.new(); _cobble_mat.albedo_color = Color(0.14, 0.14, 0.16); _cobble_mat.roughness = 0.72
	_crate_mat = StandardMaterial3D.new(); _crate_mat.albedo_color = Color(0.28, 0.19, 0.11); _crate_mat.roughness = 0.84
	_add_solid_slab("AlleyFloorBody", Vector3(0.0, -0.1, -2.5), Vector3(6.6, 0.2, 16.0), _cobble_mat)
	_add_solid_slab("AlleyWestWall", Vector3(-3.4, 2.8, -2.5), Vector3(0.65, 5.6, 16.0), _wall_mat)
	_add_solid_slab("AlleyEastWall", Vector3(3.4, 2.8, -2.5), Vector3(0.65, 5.6, 16.0), _wall_mat)
	_add_solid_slab("AlleyBackWall", Vector3(0.0, 2.8, -10.5), Vector3(7.4, 5.6, 0.65), _wall_mat)

	var cr_st := SurfaceTool.new(); cr_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for bz: float in [-7.5, -2.5, 2.0]:
		_append_slab(cr_st, Vector3(-3.0, 2.8, bz), Vector3(0.32, 5.6, 0.45))
		_append_slab(cr_st, Vector3(3.0, 2.8, bz), Vector3(0.32, 5.6, 0.45))
	_append_slab(cr_st, Vector3(0.0, 4.9, -4.5), Vector3(6.4, 0.55, 0.72))
	var bt_mi := MeshInstance3D.new(); bt_mi.name = "AlleyButtressArrayMesh"; bt_mi.mesh = cr_st.commit(); bt_mi.material_override = _wall_mat; add_child(bt_mi)

	for pr_spec: Array in [
		["res://assets/models/props/prop_crate/prop_crate.gltf", Vector3(-2.35, 0.0, -3.1), 1.0],
		["res://assets/models/props/prop_barrel/prop_barrel.gltf", Vector3(2.35, 0.0, -6.2), 1.05],
	]:
		var pr: Node3D = WeaponSocketRig.load_glb_instance(str(pr_spec[0]))
		if pr != null:
			pr.position = pr_spec[1] as Vector3; pr.scale = Vector3.ONE * float(pr_spec[2]); add_child(pr)

	var lantern := OmniLight3D.new(); lantern.light_color = Color(1.0, 0.70, 0.34); lantern.light_energy = 2.6
	lantern.omni_range = 12.0; lantern.position = Vector3(-2.4, 2.6, -4.0); add_child(lantern)
	var beams: Node3D = _VolumetricBeamsScript.new(); add_child(beams)
	beams.call("add_lantern_cone", Transform3D(Basis.from_euler(Vector3(0.0, 0.0, deg_to_rad(-18.0))), Vector3(-2.3, 2.9, -4.0)), Color(1.0, 0.72, 0.36), 3.6, 1.45)

	eldar = EldarController.new(); eldar.name = "AlleyEldar3D"; eldar.position = Vector3(0.0, 0.02, 2.2); eldar.active_control = false; add_child(eldar)
	var thug_ids: Array[String] = ["harlan_wycliffe", "garrick_morn", "tavian_rusk"]
	for ti: int in range(_thug_anchors.size()):
		var npc := CourtNPC.new(); npc.name = "AlleyThug_%d" % ti
		npc.position = _thug_anchors[ti]; npc.rotation_degrees.y = 0.0; add_child(npc)
		npc.setup_npc(thug_ids[ti], "Alley Enforcer", "Rival Crew", Vault.get_character_glb(thug_ids[ti]), "", &"none", Color.WHITE, &"sculpted")
		_npcs.append(npc)

	_add_interact("AlleyBrawlInteract", Vector3(0.0, 1.0, -3.4), Vector3(2.6, 2.0, 1.6), "Challenge Alley Gang Leader", func(_p: Node) -> void:
		start_alley_brawl(1)
	)
	_add_interact("AlleyExitInteract", Vector3(0.0, 1.0, 4.2), Vector3(2.8, 2.2, 1.4), "Withdraw to Street", func(_p: Node) -> void:
		exit_scene("withdraw")
	)
	_camera = Camera3D.new(); _camera.fov = 54.0
	_camera.look_at_from_position(Vector3(0.2, 1.9, 2.6), Vector3(0.0, 1.2, -5.0), Vector3.UP); add_child(_camera)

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
	if _wall_mat == null or _cobble_mat == null:
		return
	if biome.contains("snow") or biome.contains("nordic"):
		_wall_mat.albedo_color = Color(0.20, 0.22, 0.27); _cobble_mat.albedo_color = Color(0.16, 0.19, 0.24)
	elif biome.contains("steppe"):
		_wall_mat.albedo_color = Color(0.30, 0.22, 0.16); _cobble_mat.albedo_color = Color(0.24, 0.18, 0.13)
	else:
		_wall_mat.albedo_color = Color(0.18, 0.17, 0.19); _cobble_mat.albedo_color = Color(0.14, 0.14, 0.16)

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
