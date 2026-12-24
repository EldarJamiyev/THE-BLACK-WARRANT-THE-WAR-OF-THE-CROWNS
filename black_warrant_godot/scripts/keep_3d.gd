extends Node3D
## Keep3D — Walkable 3D Blackthorne Keep Great Hall (2.0m modular grid, hearth firelight,
## oak war-table, interactive Armory Weapon Rack, rigged Court NPCs, and playable 3rd-person Eldar Garamov).

var eldar: EldarController
var active: bool = false
var _hearth_light: OmniLight3D
var _sconce_lights: Array[OmniLight3D] = []

func _ready() -> void:
	visible = false
	_build_great_hall()
	_spawn_eldar_and_court()

func _build_great_hall() -> void:
	# Modular 2.0m-grid dark basalt stone & slate flagstone interior
	var stone_mat := StandardMaterial3D.new()
	stone_mat.albedo_texture = Vault.load_art_texture("assets/textures/micro/alpine-rock.webp")
	stone_mat.albedo_color = Color(0.32, 0.33, 0.36)
	stone_mat.uv1_triplanar = true
	stone_mat.uv1_scale = Vector3(0.35, 0.35, 0.35)
	stone_mat.roughness = 0.90

	var floor_mat := StandardMaterial3D.new()
	floor_mat.albedo_texture = Vault.load_art_texture("assets/textures/micro/alpine-rock.webp")
	floor_mat.albedo_color = Color(0.24, 0.25, 0.28)
	floor_mat.uv1_triplanar = true
	floor_mat.uv1_scale = Vector3(0.42, 0.42, 0.42)
	floor_mat.roughness = 0.78

	var oak_mat := StandardMaterial3D.new()
	oak_mat.albedo_color = Color(0.22, 0.14, 0.08)
	oak_mat.roughness = 0.72

	var brass_mat := StandardMaterial3D.new()
	brass_mat.albedo_color = Color(0.76, 0.60, 0.28)
	brass_mat.metallic = 0.85
	brass_mat.roughness = 0.32

	var banner_mat := StandardMaterial3D.new()
	banner_mat.albedo_color = Color(0.07, 0.07, 0.085)
	banner_mat.roughness = 0.88

	# Solid slate floor + physics layer 1 (24m x 32m hall)
	_add_static_box("HallFloor", Vector3(0.0, -0.25, 0.0), Vector3(24.0, 0.5, 32.0), floor_mat)
	# Outer stone walls + high vaulted roof
	_add_static_box("NorthWall", Vector3(0.0, 5.0, -16.0), Vector3(24.0, 10.0, 1.0), stone_mat)
	_add_static_box("SouthWall", Vector3(0.0, 5.0, 16.0), Vector3(24.0, 10.0, 1.0), stone_mat)
	_add_static_box("WestWall", Vector3(-12.0, 5.0, 0.0), Vector3(1.0, 10.0, 32.0), stone_mat)
	_add_static_box("EastWall", Vector3(12.0, 5.0, 0.0), Vector3(1.0, 10.0, 32.0), stone_mat)
	_add_static_box("VaultCeiling", Vector3(0.0, 10.2, 0.0), Vector3(25.0, 0.6, 33.0), stone_mat)

	# 8 massive Gothic basalt pillars + overhead timber beams + Black Banner tapestries
	for z_p: float in [-10.0, -3.5, 3.5, 10.0]:
		for x_p: float in [-7.5, 7.5]:
			_add_static_box("Pillar", Vector3(x_p, 5.0, z_p), Vector3(1.4, 10.0, 1.4), stone_mat)
			# Hanging Black Banner tapestry with brass bar
			var tap := MeshInstance3D.new()
			var tm := BoxMesh.new()
			tm.size = Vector3(0.08, 4.4, 1.25)
			tap.mesh = tm
			tap.material_override = banner_mat
			tap.position = Vector3(x_p + (0.76 if x_p < 0.0 else -0.76), 5.6, z_p)
			add_child(tap)
		# Overhead vaulted oak beam
		var beam := MeshInstance3D.new()
		var bmesh := BoxMesh.new()
		bmesh.size = Vector3(16.0, 0.6, 0.65)
		beam.mesh = bmesh
		beam.material_override = oak_mat
		beam.position = Vector3(0.0, 9.2, z_p)
		add_child(beam)

	# Central Carved Oak War-Table + Illuminated Parchment Map
	_add_static_box("WarTableTop", Vector3(0.0, 1.05, -2.0), Vector3(4.6, 0.18, 2.8), oak_mat)
	_add_static_box("WarTableBase", Vector3(0.0, 0.5, -2.0), Vector3(3.6, 1.0, 1.8), oak_mat)
	var vellum := MeshInstance3D.new()
	var vm := BoxMesh.new()
	vm.size = Vector3(3.9, 0.03, 2.2)
	vellum.mesh = vm
	var vmat := StandardMaterial3D.new()
	vmat.albedo_color = Color(0.86, 0.80, 0.66)
	vmat.roughness = 0.85
	vellum.material_override = vmat
	vellum.position = Vector3(0.0, 1.16, -2.0)
	add_child(vellum)

	# Interactive War-Table Trigger (Return to 3D Continent Map)
	var wt_interact := _make_interact_prop("WarTableInteract", Vector3(0.0, 1.1, -2.0), Vector3(4.8, 1.6, 3.0), "Survey Seven Empires 3D Atlas", func(_p: Node) -> void: Events.keep_mode_requested.emit(false))
	add_child(wt_interact)

	# Blazing Stone Hearth Fireplace at North End
	_add_static_box("HearthMantle", Vector3(0.0, 2.4, -14.8), Vector3(5.6, 4.8, 1.4), stone_mat)
	var embers := MeshInstance3D.new()
	var em := BoxMesh.new()
	em.size = Vector3(3.2, 0.45, 0.85)
	embers.mesh = em
	var emat := StandardMaterial3D.new()
	emat.albedo_color = Color(1.0, 0.48, 0.12)
	emat.emission_enabled = true
	emat.emission = Color(1.0, 0.46, 0.10) * 3.2
	embers.material_override = emat
	embers.position = Vector3(0.0, 0.35, -14.2)
	add_child(embers)

	_hearth_light = OmniLight3D.new()
	_hearth_light.light_color = Color(1.0, 0.62, 0.28)
	_hearth_light.light_energy = 5.6
	_hearth_light.omni_range = 26.0
	_hearth_light.shadow_enabled = true
	_hearth_light.position = Vector3(0.0, 2.2, -13.2)
	add_child(_hearth_light)

	# Warm front-fill royal chandelier light over War-Table so Eldar & Court armor reads crisply
	var table_fill := OmniLight3D.new()
	table_fill.light_color = Color(1.0, 0.84, 0.64)
	table_fill.light_energy = 3.4
	table_fill.omni_range = 18.0
	table_fill.position = Vector3(0.0, 4.6, 3.0)
	add_child(table_fill)

	# Warm hammered-brass wall sconce lights & real 8K watch braziers
	for sp: Vector3 in [Vector3(-6.2, 0.0, -5.5), Vector3(6.2, 0.0, -5.5), Vector3(-6.2, 0.0, 5.5), Vector3(6.2, 0.0, 5.5)]:
		var brazier: Node3D = WeaponSocketRig.load_glb_instance("res://assets_3d/watch-brazier-heather.glb")
		if brazier != null:
			brazier.position = sp
			brazier.scale = Vector3.ONE * 0.55
			add_child(brazier)
		var l := OmniLight3D.new()
		l.light_color = Color(1.0, 0.68, 0.34)
		l.light_energy = 3.2
		l.omni_range = 15.0
		l.position = sp + Vector3(0.0, 2.4, 0.0)
		add_child(l)
		_sconce_lights.append(l)

	# Interactive Armory Weapon Rack on East Pillar (live BoneAttachment3D weapon swap!)
	_add_static_box("ArmoryRack", Vector3(6.2, 0.85, 0.0), Vector3(0.65, 1.7, 2.6), oak_mat)
	var rack_trim := MeshInstance3D.new()
	var rtm := BoxMesh.new()
	rtm.size = Vector3(0.72, 0.12, 2.65)
	rack_trim.mesh = rtm
	rack_trim.material_override = brass_mat
	rack_trim.position = Vector3(6.2, 1.65, 0.0)
	add_child(rack_trim)

	var armory_interact := _make_interact_prop("ArmoryInteract", Vector3(6.0, 1.0, 0.0), Vector3(1.6, 2.0, 3.0), "Swap Weapon at Blackthorne Armory", func(p: Node) -> void:
		if p is EldarController:
			var wname: String = (p as EldarController).cycle_armory_weapon()
			CampaignState.add_chronicle("Eldar Garamov equipped %s from the Blackthorne Armory." % wname)
	)
	add_child(armory_interact)

	# Box-Projected ReflectionProbe for realistic dark steel & brass sheen (Rule #182)
	var probe := ReflectionProbe.new()
	probe.box_projection = true
	probe.size = Vector3(24.0, 10.0, 32.0)
	probe.position = Vector3(0.0, 5.0, 0.0)
	probe.intensity = 0.75
	add_child(probe)

	# Great Hall Acoustic Reverb Zone (Rule #293)
	var rev_area := Area3D.new()
	rev_area.audio_bus_override = true
	rev_area.audio_bus_name = &"KeepReverb"
	var rcol := CollisionShape3D.new()
	var rbox := BoxShape3D.new()
	rbox.size = Vector3(24.0, 10.0, 32.0)
	rcol.shape = rbox
	rcol.position = Vector3(0.0, 5.0, 0.0)
	rev_area.add_child(rcol)
	add_child(rev_area)

func _add_static_box(n: String, pos: Vector3, sz: Vector3, mat: Material) -> void:
	var body := StaticBody3D.new()
	body.name = n
	body.collision_layer = 1
	body.position = pos
	var col := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = sz
	col.shape = shape
	body.add_child(col)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = sz
	mi.mesh = bm
	mi.material_override = mat
	body.add_child(mi)
	add_child(body)

func _make_interact_prop(n: String, pos: Vector3, sz: Vector3, label_text: String, cb: Callable) -> StaticBody3D:
	var body := StaticBody3D.new()
	body.name = n
	body.collision_layer = (1 << 5) # Layer 6: Interact
	body.collision_mask = 0
	body.position = pos
	var col := CollisionShape3D.new()
	var b := BoxShape3D.new()
	b.size = sz
	col.shape = b
	body.add_child(col)
	var script := GDScript.new()
	script.source_code = "extends StaticBody3D\nvar _lbl: String = ''\nvar _cb: Callable\nfunc get_interact_label() -> String:\n\treturn _lbl\nfunc on_interact(p: Node) -> void:\n\tif _cb.is_valid():\n\t\t_cb.call(p)\n"
	script.reload()
	body.set_script(script)
	body.set("_lbl", label_text)
	body.set("_cb", cb)
	return body

func _spawn_eldar_and_court() -> void:
	eldar = EldarController.new()
	eldar.name = "EldarGaramov3D"
	eldar.position = Vector3(0.0, 0.05, 5.2)
	add_child(eldar)

	var npcs: Array = [
		["aliya_jamiyeva", "Aliya Jamiyeva", "Sovereign Consort", Vector3(-3.4, 0.0, -3.6), 30.0, "res://assets/models/characters/char_black_banner_infantry.glb", ""],
		["cedric_ravenshield", "Cedric Ravenshield", "Black Banner Marshal", Vector3(3.4, 0.0, -3.6), -30.0, "res://assets/models/characters/char_black_banner_infantry.glb", "wpn_black_banner_halberd"],
		["korvin_varga", "Korvin Varga", "Deep Reach Master Engineer", Vector3(-4.2, 0.0, 1.5), 70.0, "res://assets/models/characters/char_blackthorne_crossbow.glb", ""],
		["alistair_penrose", "Lord Alistair Penrose", "House Chancellor", Vector3(4.2, 0.0, 2.2), -70.0, "res://assets/models/characters/char_blackthorne_crossbow.glb", ""]
	]
	for spec: Variant in npcs:
		var arr: Array = spec as Array
		var npc := CourtNPC.new()
		npc.name = "NPC_" + str(arr[0])
		npc.position = arr[3] as Vector3
		npc.rotation_degrees.y = float(arr[4])
		add_child(npc)
		npc.setup_npc(str(arr[0]), str(arr[1]), str(arr[2]), str(arr[5]), str(arr[6]))

func enter_keep() -> void:
	active = true
	visible = true
	eldar.position = Vector3(0.0, 0.05, 5.2)
	eldar.active_control = true
	eldar.camera.make_current()
	AudioManager.play_mood("court")

func exit_keep() -> void:
	active = false
	visible = false
	eldar.active_control = false
	Events.interact_prompt_changed.emit("", false)

func _process(_delta: float) -> void:
	if not active:
		return
	var t: float = Time.get_ticks_msec() * 0.001
	if _hearth_light != null:
		_hearth_light.light_energy = 5.2 + sin(t * 6.5) * 0.45
	for i: int in range(_sconce_lights.size()):
		_sconce_lights[i].light_energy = 3.1 + sin(t * 5.0 + float(i) * 1.4) * 0.25
