class_name AlleySkirmish3D
extends Node3D
## AlleySkirmish3D — Dark Cobblestone Alleyway Brawl Scene (Zero Primitive Meshes).
## Procedural ArrayMesh brick/slate walls, timber crates, lantern posts, rival gang combatants,
## interactive directional brawl rounds, win/loss outcome, and alley boss installation API.

signal scene_completed(result: Dictionary)
signal brawl_round_resolved(round_num: int, player_hp: float, enemy_hp: float)
signal alley_boss_installed(settlement_id: String, companion_id: String)

var settlement_id: String = "greybridge"
var biome: String = "nordic_stone"
var active: bool = false
var brawl_active: bool = false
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

func start_alley_brawl(difficulty: int = 1) -> Dictionary:
	var diff: int = clampi(difficulty, 1, 4)
	active = true
	visible = true
	brawl_active = true
	round_number = 0
	player_hp = 100.0
	enemy_thug_count = 2 + diff
	enemy_gang_hp = float(65 + diff * 28)
	last_victory = false
	if _camera != null:
		_camera.make_current()
	return {
		"active": true,
		"settlement_id": settlement_id,
		"thug_count": enemy_thug_count,
		"player_hp": player_hp,
		"enemy_hp": enemy_gang_hp,
	}

func step_brawl_round(player_attack_dir: int = 0) -> Dictionary:
	if not brawl_active:
		return { "ok": false, "active": false }
	round_number += 1
	var dir_bonus: float = 1.25 if (player_attack_dir == (round_number % 4)) else 1.0
	var dmg_to_gang: float = 28.0 * dir_bonus
	var dmg_to_player: float = maxf(6.0, float(enemy_thug_count) * 4.5 - float(round_number) * 1.2)
	enemy_gang_hp = maxf(0.0, enemy_gang_hp - dmg_to_gang)
	player_hp = maxf(0.0, player_hp - dmg_to_player)
	brawl_round_resolved.emit(round_number, player_hp, enemy_gang_hp)
	if enemy_gang_hp <= 0.0:
		return resolve_brawl_outcome(true)
	if player_hp <= 0.0:
		return resolve_brawl_outcome(false)
	return {
		"ok": true,
		"active": true,
		"round": round_number,
		"player_hp": player_hp,
		"enemy_hp": enemy_gang_hp,
	}

func resolve_brawl_outcome(victory: bool) -> Dictionary:
	_cache_autoloads()
	brawl_active = false
	active = false
	visible = false
	last_victory = victory
	var silver_delta: int = (120 + enemy_thug_count * 25) if victory else -45
	if _campaign_state != null:
		_campaign_state.set("treasury_sm", maxi(0, int(_campaign_state.get("treasury_sm")) + silver_delta))
	var res: Dictionary = {
		"ok": true,
		"scene": "alley_skirmish_3d",
		"settlement_id": settlement_id,
		"victory": victory,
		"rounds": round_number,
		"silver_delta": silver_delta,
		"player_hp_remaining": player_hp,
	}
	scene_completed.emit(res)
	return res

func install_alley_boss(companion_id: String) -> Dictionary:
	if companion_id.strip_edges().is_empty():
		return { "ok": false, "reason": "empty_companion_id" }
	if not last_victory:
		return { "ok": false, "reason": "alley_not_cleared" }
	installed_boss_id = companion_id
	passive_daily_income_sm = 38
	alley_boss_installed.emit(settlement_id, companion_id)
	return {
		"ok": true,
		"settlement_id": settlement_id,
		"boss_id": installed_boss_id,
		"daily_income_sm": passive_daily_income_sm,
	}

func get_thug_spawn_positions() -> Array[Vector3]:
	return _thug_anchors.duplicate()

func _build_alley_geometry() -> void:
	_built = true
	_wall_mat = StandardMaterial3D.new()
	_wall_mat.albedo_color = Color(0.18, 0.17, 0.19)
	_wall_mat.roughness = 0.90
	_cobble_mat = StandardMaterial3D.new()
	_cobble_mat.albedo_color = Color(0.14, 0.14, 0.16)
	_cobble_mat.roughness = 0.72
	_crate_mat = StandardMaterial3D.new()
	_crate_mat.albedo_color = Color(0.28, 0.19, 0.11)
	_crate_mat.roughness = 0.84

	var fl_st := SurfaceTool.new()
	fl_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	_append_slab(fl_st, Vector3(0.0, -0.1, -2.5), Vector3(6.6, 0.2, 16.0))
	var fl_mi := MeshInstance3D.new()
	fl_mi.name = "AlleyCobblesArrayMesh"
	fl_mi.mesh = fl_st.commit()
	fl_mi.material_override = _cobble_mat
	add_child(fl_mi)

	var wl_st := SurfaceTool.new()
	wl_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	_append_slab(wl_st, Vector3(-3.4, 2.8, -2.5), Vector3(0.65, 5.6, 16.0))
	_append_slab(wl_st, Vector3(3.4, 2.8, -2.5), Vector3(0.65, 5.6, 16.0))
	_append_slab(wl_st, Vector3(0.0, 2.8, -10.5), Vector3(7.4, 5.6, 0.65))
	# Buttresses & overhead arch lintel
	for bz: float in [-7.5, -2.5, 2.0]:
		_append_slab(wl_st, Vector3(-3.0, 2.8, bz), Vector3(0.32, 5.6, 0.45))
		_append_slab(wl_st, Vector3(3.0, 2.8, bz), Vector3(0.32, 5.6, 0.45))
	_append_slab(wl_st, Vector3(0.0, 4.9, -4.5), Vector3(6.4, 0.55, 0.72))
	var wl_mi := MeshInstance3D.new()
	wl_mi.name = "AlleyWallsArrayMesh"
	wl_mi.mesh = wl_st.commit()
	wl_mi.material_override = _wall_mat
	add_child(wl_mi)

	var cr_st := SurfaceTool.new()
	cr_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	_append_slab(cr_st, Vector3(-2.35, 0.45, -3.1), Vector3(0.9, 0.9, 0.9))
	_append_slab(cr_st, Vector3(-2.25, 1.25, -3.2), Vector3(0.7, 0.7, 0.7))
	_append_slab(cr_st, Vector3(2.4, 0.45, -6.2), Vector3(1.1, 0.9, 0.8))
	var cr_mi := MeshInstance3D.new()
	cr_mi.name = "AlleyCratesArrayMesh"
	cr_mi.mesh = cr_st.commit()
	cr_mi.material_override = _crate_mat
	add_child(cr_mi)

	var lantern := OmniLight3D.new()
	lantern.light_color = Color(1.0, 0.70, 0.34)
	lantern.light_energy = 2.6
	lantern.omni_range = 12.0
	lantern.position = Vector3(-2.4, 2.6, -4.0)
	add_child(lantern)

	_camera = Camera3D.new()
	_camera.fov = 54.0
	_camera.look_at_from_position(Vector3(0.2, 1.9, 2.6), Vector3(0.0, 1.2, -5.0), Vector3.UP)
	add_child(_camera)

func _apply_biome_palette() -> void:
	if _wall_mat == null or _cobble_mat == null:
		return
	if biome.contains("snow") or biome.contains("nordic"):
		_wall_mat.albedo_color = Color(0.20, 0.22, 0.27)
		_cobble_mat.albedo_color = Color(0.16, 0.19, 0.24)
	elif biome.contains("steppe"):
		_wall_mat.albedo_color = Color(0.30, 0.22, 0.16)
		_cobble_mat.albedo_color = Color(0.24, 0.18, 0.13)
	else:
		_wall_mat.albedo_color = Color(0.18, 0.17, 0.19)
		_cobble_mat.albedo_color = Color(0.14, 0.14, 0.16)

func _append_slab(st: SurfaceTool, center: Vector3, sz: Vector3) -> void:
	var hx: float = sz.x * 0.5; var hy: float = sz.y * 0.5; var hz: float = sz.z * 0.5
	var faces: Array = [
		[Vector3.UP, Vector3(-hx,hy,-hz), Vector3(hx,hy,-hz), Vector3(hx,hy,hz), Vector3(-hx,hy,hz)],
		[Vector3.DOWN, Vector3(-hx,-hy,hz), Vector3(hx,-hy,hz), Vector3(hx,-hy,-hz), Vector3(-hx,-hy,-hz)],
		[Vector3.BACK, Vector3(-hx,-hy,hz), Vector3(-hx,hy,hz), Vector3(hx,hy,hz), Vector3(hx,-hy,hz)],
		[Vector3.FORWARD, Vector3(hx,-hy,-hz), Vector3(hx,hy,-hz), Vector3(-hx,hy,-hz), Vector3(-hx,-hy,-hz)],
		[Vector3.RIGHT, Vector3(hx,-hy,hz), Vector3(hx,hy,hz), Vector3(hx,hy,-hz), Vector3(hx,-hy,-hz)],
		[Vector3.LEFT, Vector3(-hx,-hy,-hz), Vector3(-hx,hy,-hz), Vector3(-hx,hy,hz), Vector3(-hx,-hy,hz)],
	]
	for f_v: Variant in faces:
		var f: Array = f_v as Array
		var n: Vector3 = f[0] as Vector3
		var p0: Vector3 = center + (f[1] as Vector3); var p1: Vector3 = center + (f[2] as Vector3)
		var p2: Vector3 = center + (f[3] as Vector3); var p3: Vector3 = center + (f[4] as Vector3)
		st.set_normal(n); st.set_uv(Vector2(0,0)); st.add_vertex(p0)
		st.set_normal(n); st.set_uv(Vector2(1,0)); st.add_vertex(p1)
		st.set_normal(n); st.set_uv(Vector2(1,1)); st.add_vertex(p2)
		st.set_normal(n); st.set_uv(Vector2(0,0)); st.add_vertex(p0)
		st.set_normal(n); st.set_uv(Vector2(1,1)); st.add_vertex(p2)
		st.set_normal(n); st.set_uv(Vector2(0,1)); st.add_vertex(p3)
