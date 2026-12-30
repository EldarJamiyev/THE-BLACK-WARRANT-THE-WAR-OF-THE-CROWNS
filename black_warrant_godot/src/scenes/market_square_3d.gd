class_name MarketSquare3D
extends Node3D
## MarketSquare3D — Walkable Cobbled Merchant Square (Zero Primitive Meshes).
## Procedural ArrayMesh courtyard/stalls, sculpted crates/barrels/carts, trader NPCs,
## walkable EldarController, and [E] Trade Market / Smithy / Town Board / Exit interactables.

signal scene_completed(result: Dictionary)
signal exit_requested(reason: String)
signal trade_opened(settlement_id: String)
signal smithy_opened(settlement_id: String)
signal board_opened(settlement_id: String)

var settlement_id: String = "blackthorne_keep"
var biome: String = "nordic_stone"
var active: bool = false
var eldar: EldarController = null
var last_action: String = ""

var _built: bool = false
var _camera: Camera3D = null
var _cobble_mat: StandardMaterial3D = null
var _timber_mat: StandardMaterial3D = null
var _awning_mat: StandardMaterial3D = null
var _npcs: Array[CourtNPC] = []
var _interactables: Array[KeepInteractable] = []

func _ready() -> void:
	if not _built:
		_build_square_geometry()
	visible = false
	_set_collision_enabled(false)

func setup_for_settlement(p_settlement_id: String, p_biome: String = "nordic_stone") -> void:
	settlement_id = p_settlement_id if not p_settlement_id.is_empty() else "blackthorne_keep"
	biome = p_biome.to_lower() if not p_biome.is_empty() else "nordic_stone"
	if not _built:
		_build_square_geometry()
	_apply_biome_palette()

func enter_scene() -> void:
	active = true
	visible = true
	_set_collision_enabled(true)
	if eldar != null and is_instance_valid(eldar):
		eldar.position = Vector3(0.0, 0.02, 7.2)
		eldar.active_control = true
		if DisplayServer.get_name() != "headless":
			eldar.set_keep_mouse_captured(true)
		if eldar.camera != null:
			eldar.camera.make_current()
	elif _camera != null:
		_camera.make_current()
	var slot: String = "steppe_wind" if biome.contains("steppe") else ("summer_meadow" if biome.contains("summer") else "autumn_wind")
	AudioManager.play_ambience_slot(slot, 1.0)

func exit_scene(reason: String = "depart") -> void:
	active = false
	visible = false
	_set_collision_enabled(false)
	if eldar != null and is_instance_valid(eldar):
		eldar.active_control = false
		if DisplayServer.get_name() != "headless":
			eldar.set_keep_mouse_captured(false)
	var res: Dictionary = {
		"scene": "market_square_3d",
		"settlement_id": settlement_id,
		"biome": biome,
		"reason": reason,
		"last_action": last_action,
	}
	exit_requested.emit(reason)
	scene_completed.emit(res)

func trigger_interactable(action_id: String) -> bool:
	match action_id:
		"trade":
			last_action = "trade"
			trade_opened.emit(settlement_id)
			return true
		"smithy":
			last_action = "smithy"
			smithy_opened.emit(settlement_id)
			return true
		"board":
			last_action = "board"
			board_opened.emit(settlement_id)
			return true
		"exit":
			last_action = "exit"
			exit_scene("depart")
			return true
	return false

func get_interactable_count() -> int:
	return _interactables.size()

func get_npc_count() -> int:
	return _npcs.size()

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

func _build_square_geometry() -> void:
	_built = true
	_cobble_mat = StandardMaterial3D.new()
	_cobble_mat.albedo_color = Color(0.32, 0.31, 0.29)
	_cobble_mat.roughness = 0.86
	_timber_mat = StandardMaterial3D.new()
	_timber_mat.albedo_color = Color(0.30, 0.20, 0.12)
	_timber_mat.roughness = 0.82
	_awning_mat = StandardMaterial3D.new()
	_awning_mat.albedo_color = Color(0.46, 0.18, 0.14)
	_awning_mat.roughness = 0.90

	_add_solid_slab("MarketGroundBody", Vector3(0.0, -0.15, 0.0), Vector3(24.0, 0.3, 22.0), _cobble_mat)
	_add_solid_slab("MarketNorthWall", Vector3(0.0, 2.2, -10.8), Vector3(24.0, 4.4, 0.6), _cobble_mat)
	_add_solid_slab("MarketWestWall", Vector3(-11.8, 2.2, 0.0), Vector3(0.6, 4.4, 22.0), _cobble_mat)
	_add_solid_slab("MarketEastWall", Vector3(11.8, 2.2, 0.0), Vector3(0.6, 4.4, 22.0), _cobble_mat)

	var stall_st := SurfaceTool.new()
	stall_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var awning_st := SurfaceTool.new()
	awning_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for sx: float in [-5.6, 0.0, 5.6]:
		var sz: float = -4.2 if sx == 0.0 else -2.6
		_append_slab(stall_st, Vector3(sx, 0.55, sz), Vector3(3.4, 1.1, 1.25))
		for px: float in [-1.55, 1.55]:
			_append_slab(stall_st, Vector3(sx + px, 1.55, sz - 0.5), Vector3(0.14, 3.1, 0.14))
			_append_slab(stall_st, Vector3(sx + px, 1.35, sz + 0.5), Vector3(0.14, 2.7, 0.14))
		_append_slab(awning_st, Vector3(sx, 2.95, sz), Vector3(3.8, 0.12, 1.9))
	var stall_mi := MeshInstance3D.new()
	stall_mi.name = "MarketTimberStallsArrayMesh"
	stall_mi.mesh = stall_st.commit()
	stall_mi.material_override = _timber_mat
	add_child(stall_mi)
	var awn_mi := MeshInstance3D.new()
	awn_mi.name = "MarketAwningsArrayMesh"
	awn_mi.mesh = awning_st.commit()
	awn_mi.material_override = _awning_mat
	add_child(awn_mi)

	for prop_spec: Array in [
		["res://assets/models/props/prop_barrel/prop_barrel.gltf", Vector3(-3.2, 0.0, -2.0), 1.05],
		["res://assets/models/props/prop_crate/prop_crate.gltf", Vector3(-7.8, 0.0, -1.6), 1.12],
		["res://assets_3d/props/medieval_cart.glb", Vector3(7.6, 0.0, 2.2), 0.72],
		["res://assets_3d/keep/anvil_prop.glb", Vector3(5.6, 0.0, -0.8), 0.62],
	]:
		var pr: Node3D = WeaponSocketRig.load_glb_instance(str(prop_spec[0]))
		if pr != null:
			pr.position = prop_spec[1] as Vector3
			pr.scale = Vector3.ONE * float(prop_spec[2])
			add_child(pr)

	var sun := DirectionalLight3D.new()
	sun.light_color = Color(1.0, 0.88, 0.72)
	sun.light_energy = 1.45
	sun.rotation_degrees = Vector3(-36.0, -40.0, 0.0)
	add_child(sun)

	eldar = EldarController.new()
	eldar.name = "MarketEldar3D"
	eldar.position = Vector3(0.0, 0.02, 7.2)
	eldar.active_control = false
	add_child(eldar)

	for n_spec: Array in [
		["odran_voss", "Master Odran Voss", "Quartermaster Factor", Vector3(-5.6, 0.0, -3.7), 0.0],
		["hadrik_stonehand", "Master Hadrik Stonehand", "Master Armorer", Vector3(5.6, 0.0, -3.7), -12.0],
		["alistair_penrose", "Town Factor", "Guild Clerk", Vector3(0.0, 0.0, -5.2), 0.0],
	]:
		var npc := CourtNPC.new()
		npc.name = "MarketNPC_" + str(n_spec[0])
		npc.position = n_spec[3] as Vector3
		npc.rotation_degrees.y = float(n_spec[4])
		add_child(npc)
		npc.setup_npc(str(n_spec[0]), str(n_spec[1]), str(n_spec[2]), Vault.get_character_glb(str(n_spec[0])), "", &"none", Color.WHITE, &"sculpted")
		_npcs.append(npc)

	_add_interact("MarketTradeInteract", Vector3(-5.6, 1.0, -1.5), Vector3(2.8, 2.0, 1.6), "Trade Goods & Grain Ledger", func(_p: Node) -> void:
		trigger_interactable("trade")
	)
	_add_interact("MarketSmithyInteract", Vector3(5.6, 1.0, -1.5), Vector3(2.8, 2.0, 1.6), "Blacksmith Forge & Modular Blades", func(_p: Node) -> void:
		trigger_interactable("smithy")
	)
	_add_interact("MarketBoardInteract", Vector3(0.0, 1.0, -3.1), Vector3(2.6, 2.0, 1.6), "Town Notice Board & Contracts", func(_p: Node) -> void:
		trigger_interactable("board")
	)
	_add_interact("MarketExitInteract", Vector3(0.0, 1.0, 9.2), Vector3(3.4, 2.2, 1.4), "Depart Market Square", func(_p: Node) -> void:
		trigger_interactable("exit")
	)

	_camera = Camera3D.new()
	_camera.fov = 52.0
	_camera.look_at_from_position(Vector3(0.0, 3.6, 10.2), Vector3(0.0, 1.1, -3.0), Vector3.UP)
	add_child(_camera)

func _add_interact(n: String, pos: Vector3, sz: Vector3, label_text: String, cb: Callable) -> void:
	var body := KeepInteractable.new()
	body.name = n
	body.position = pos
	body.configure(label_text, cb, 2.6, 0.72)
	var col := CollisionShape3D.new()
	var b := BoxShape3D.new()
	b.size = sz
	col.shape = b
	body.add_child(col)
	add_child(body)
	_interactables.append(body)

func _add_solid_slab(n: String, pos: Vector3, sz: Vector3, mat: Material) -> void:
	var body := StaticBody3D.new()
	body.name = n
	body.collision_layer = 1
	body.position = pos
	var col := CollisionShape3D.new()
	var b := BoxShape3D.new()
	b.size = sz
	col.shape = b
	body.add_child(col)
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	_append_slab(st, Vector3.ZERO, sz)
	var mi := MeshInstance3D.new()
	mi.mesh = st.commit()
	mi.material_override = mat
	body.add_child(mi)
	add_child(body)

func _apply_biome_palette() -> void:
	if _cobble_mat == null or _awning_mat == null:
		return
	if biome.contains("snow") or biome.contains("nordic"):
		_cobble_mat.albedo_color = Color(0.36, 0.39, 0.44)
		_awning_mat.albedo_color = Color(0.36, 0.14, 0.14)
	elif biome.contains("steppe"):
		_cobble_mat.albedo_color = Color(0.42, 0.34, 0.24)
		_awning_mat.albedo_color = Color(0.62, 0.38, 0.14)
	else:
		_cobble_mat.albedo_color = Color(0.32, 0.31, 0.29)
		_awning_mat.albedo_color = Color(0.46, 0.18, 0.14)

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
