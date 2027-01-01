class_name FrostgateOuterHall3D
extends Node3D
## FrostgateOuterHall3D — Solemn Northern Diplomatic Threshold Hall (Zero Primitive Meshes).
## Vaulted stone ArrayMesh hall, carved dais, snow-lit arched windows, diplomatic envoy NPCs,
## walkable EldarController, KeepReverb routing, and [E] Inspect Record / Parley / Exit.

const _VolumetricBeamsScript := preload("res://src/visuals/volumetric_beam_director.gd")

signal scene_completed(result: Dictionary)
signal exit_requested(reason: String)
signal record_inspected(settlement_id: String)
signal envoy_parley_requested(character_id: String)

var settlement_id: String = "frostgate"
var biome: String = "nordic_snow"
var active: bool = false
var eldar: EldarController = null
var last_action: String = ""

var _built: bool = false
var _camera: Camera3D = null
var _stone_mat: StandardMaterial3D = null
var _glass_mat: StandardMaterial3D = null
var _npcs: Array[CourtNPC] = []
var _interactables: Array[KeepInteractable] = []

func _ready() -> void:
	if not _built:
		_build_hall_geometry()
	visible = false
	_set_collision_enabled(false)

func setup_for_settlement(p_settlement_id: String, p_biome: String = "nordic_snow") -> void:
	settlement_id = p_settlement_id if not p_settlement_id.is_empty() else "frostgate"
	biome = p_biome.to_lower() if not p_biome.is_empty() else "nordic_snow"
	if not _built:
		_build_hall_geometry()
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
	AudioManager.play_ambience_slot("cathedral_vault", 1.2)

func exit_scene(reason: String = "depart") -> void:
	active = false
	visible = false
	_set_collision_enabled(false)
	if eldar != null and is_instance_valid(eldar):
		eldar.active_control = false
		if DisplayServer.get_name() != "headless":
			eldar.set_keep_mouse_captured(false)
	var res: Dictionary = {
		"scene": "frostgate_outer_hall_3d",
		"settlement_id": settlement_id,
		"biome": biome,
		"reason": reason,
		"last_action": last_action,
	}
	exit_requested.emit(reason)
	scene_completed.emit(res)

func trigger_interactable(action_id: String) -> bool:
	match action_id:
		"inspect_record":
			last_action = "inspect_record"
			record_inspected.emit(settlement_id)
			return true
		"parley":
			last_action = "parley"
			envoy_parley_requested.emit("eveline_rosenthal")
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

func _build_hall_geometry() -> void:
	_built = true
	_stone_mat = StandardMaterial3D.new()
	_stone_mat.albedo_color = Color(0.27, 0.30, 0.34)
	_stone_mat.roughness = 0.88
	_glass_mat = StandardMaterial3D.new()
	_glass_mat.albedo_color = Color(0.62, 0.74, 0.88)
	_glass_mat.emission_enabled = true
	_glass_mat.emission = Color(0.55, 0.68, 0.84) * 0.75
	_glass_mat.roughness = 0.25

	_add_solid_slab("FrostgateFloorBody", Vector3(0.0, -0.15, 0.0), Vector3(14.0, 0.3, 20.0), _stone_mat)
	_add_solid_slab("FrostgateNorthWall", Vector3(0.0, 3.8, -9.8), Vector3(14.0, 7.6, 0.6), _stone_mat)
	_add_solid_slab("FrostgateWestWall", Vector3(-6.8, 3.8, 0.0), Vector3(0.6, 7.6, 20.0), _stone_mat)
	_add_solid_slab("FrostgateEastWall", Vector3(6.8, 3.8, 0.0), Vector3(0.6, 7.6, 20.0), _stone_mat)
	_add_solid_slab("FrostgateCeiling", Vector3(0.0, 7.6, 0.0), Vector3(14.6, 0.5, 20.6), _stone_mat)

	# Carved stepped dais + vaulted stone ribs (pure ArrayMesh)
	var arch_st := SurfaceTool.new()
	arch_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	_append_slab(arch_st, Vector3(0.0, 0.18, -6.2), Vector3(7.4, 0.36, 4.6))
	_append_slab(arch_st, Vector3(0.0, 0.42, -6.8), Vector3(5.6, 0.28, 3.0))
	for az: float in [-6.0, -1.5, 3.0]:
		_append_slab(arch_st, Vector3(-6.2, 3.6, az), Vector3(0.55, 7.2, 0.55))
		_append_slab(arch_st, Vector3(6.2, 3.6, az), Vector3(0.55, 7.2, 0.55))
		_append_slab(arch_st, Vector3(0.0, 7.1, az), Vector3(13.0, 0.55, 0.55))
	var arch_mi := MeshInstance3D.new()
	arch_mi.name = "FrostgateVaultedRibsArrayMesh"
	arch_mi.mesh = arch_st.commit()
	arch_mi.material_override = _stone_mat
	add_child(arch_mi)

	# Snow-lit lancet arched windows along west wall
	var win_st := SurfaceTool.new()
	win_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for wz: float in [-5.2, -0.4, 4.2]:
		_append_slab(win_st, Vector3(-6.45, 3.9, wz), Vector3(0.12, 3.8, 1.35))
	var win_mi := MeshInstance3D.new()
	win_mi.name = "FrostgateSnowWindowsArrayMesh"
	win_mi.mesh = win_st.commit()
	win_mi.material_override = _glass_mat
	add_child(win_mi)

	var lect: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/keep/lectern_book.glb")
	if lect != null:
		lect.position = Vector3(-1.9, 0.36, -5.6)
		add_child(lect)

	var cold_sun := DirectionalLight3D.new()
	cold_sun.light_color = Color(0.76, 0.85, 0.98)
	cold_sun.light_energy = 1.25
	cold_sun.rotation_degrees = Vector3(-28.0, -72.0, 0.0)
	add_child(cold_sun)

	var brazier_lt := OmniLight3D.new()
	brazier_lt.light_color = Color(1.0, 0.66, 0.30)
	brazier_lt.light_energy = 2.4
	brazier_lt.omni_range = 14.0
	brazier_lt.position = Vector3(2.8, 1.8, -5.2)
	add_child(brazier_lt)
	var beams: Node3D = _VolumetricBeamsScript.new()
	add_child(beams)
	for wz: float in [-5.2, -0.4, 4.2]:
		beams.call("add_window_beam", Transform3D(Basis.from_euler(Vector3(0.0, 0.0, deg_to_rad(52.0))), Vector3(-6.2, 5.2, wz)), Color(0.76, 0.86, 0.99), 8.5, 1.45)
	beams.call("add_lantern_cone", Transform3D(Basis.IDENTITY, Vector3(2.8, 3.6, -5.2)), Color(1.0, 0.68, 0.32), 4.0, 1.65)

	eldar = EldarController.new()
	eldar.name = "FrostgateEldar3D"
	eldar.position = Vector3(0.0, 0.02, 7.2)
	eldar.active_control = false
	add_child(eldar)

	for n_spec: Array in [
		["eveline_rosenthal", "Lady Eveline Rosenthal", "Diplomatic Envoy", Vector3(0.0, 0.56, -7.2), 0.0],
		["lucien_veyne", "Lord Lucien Veyne", "Border Watcher", Vector3(2.4, 0.0, -3.4), -35.0],
	]:
		var npc := CourtNPC.new()
		npc.name = "FrostgateNPC_" + str(n_spec[0])
		npc.position = n_spec[3] as Vector3
		npc.rotation_degrees.y = float(n_spec[4])
		add_child(npc)
		npc.setup_npc(str(n_spec[0]), str(n_spec[1]), str(n_spec[2]), Vault.get_character_glb(str(n_spec[0])), "", &"none", Color.WHITE, &"sculpted")
		_npcs.append(npc)

	_add_interact("FrostgateRecordInteract", Vector3(-1.9, 1.1, -4.6), Vector3(1.8, 2.0, 1.6), "Inspect Border Transit Record", func(_p: Node) -> void:
		trigger_interactable("inspect_record")
	)
	_add_interact("FrostgateParleyInteract", Vector3(0.0, 1.2, -5.2), Vector3(2.6, 2.2, 2.0), "Parley with Diplomatic Envoy", func(_p: Node) -> void:
		trigger_interactable("parley")
	)
	_add_interact("FrostgateExitInteract", Vector3(0.0, 1.0, 8.8), Vector3(3.2, 2.2, 1.4), "Leave Frostgate Outer Hall", func(_p: Node) -> void:
		trigger_interactable("exit")
	)

	var rev_area := Area3D.new()
	rev_area.audio_bus_override = true
	rev_area.audio_bus_name = &"KeepReverb"
	var rcol := CollisionShape3D.new()
	var rbox := BoxShape3D.new()
	rbox.size = Vector3(14.0, 7.6, 20.0)
	rcol.shape = rbox
	rcol.position = Vector3(0.0, 3.8, 0.0)
	rev_area.add_child(rcol)
	add_child(rev_area)

	_camera = Camera3D.new()
	_camera.fov = 52.0
	_camera.look_at_from_position(Vector3(0.0, 2.7, 8.8), Vector3(0.0, 1.4, -6.4), Vector3.UP)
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
	if _stone_mat == null or _glass_mat == null:
		return
	if biome.contains("snow") or biome.contains("nordic"):
		_stone_mat.albedo_color = Color(0.27, 0.30, 0.34)
		_glass_mat.emission = Color(0.55, 0.68, 0.84) * 0.75
	else:
		_stone_mat.albedo_color = Color(0.30, 0.28, 0.26)
		_glass_mat.emission = Color(0.76, 0.72, 0.58) * 0.65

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
