extends Node3D
## Battle3D — Real-Time 3D Tactical Battlefield (Greybridge Alpine Crossing)
## Features real skeletal rigged medieval warriors (WeaponSocketRig / BoneAttachment3D <0.05m grip),
## VfxPool ring buffers, AttackTokenManager, crossbow ballistics, hitstop & QA socket camera.

signal battle_finished(victory: bool, enemy_name: String, friendly_losses: int, enemy_losses: int)

var battle_cam: Camera3D
var soldiers: Array[RiggedSoldier] = []
var vfx_pool: VfxPool
var token_manager: AttackTokenManager
var current_order: String = "shieldwall"
var active: bool = false
var enemy_label: String = "Hostile Frontier Vanguard"
var eldar_soldier: RiggedSoldier = null
var _default_cam_pos: Vector3 = Vector3(20.0, 14.5, 22.0)
var _default_cam_target: Vector3 = Vector3(0.0, 1.4, 0.0)
var _volley_timer: float = 0.0

func _ready() -> void:
	visible = false
	token_manager = AttackTokenManager.new()
	token_manager.name = "AttackTokenManager"
	add_child(token_manager)

	vfx_pool = VfxPool.new()
	vfx_pool.name = "VfxPool"
	add_child(vfx_pool)

	_build_arena()

func _compute_mesh_aabb(node: Node3D, parent_xf: Transform3D = Transform3D.IDENTITY) -> Dictionary:
	var has_box: bool = false
	var combined := AABB()
	var cur_xf: Transform3D = parent_xf * node.transform
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		if mi.mesh != null:
			var local_aabb: AABB = mi.mesh.get_aabb()
			for i: int in range(8):
				var corner: Vector3 = cur_xf * local_aabb.get_endpoint(i)
				if not has_box:
					combined = AABB(corner, Vector3.ZERO)
					has_box = true
				else:
					combined = combined.expand(corner)
	for child: Node in node.get_children():
		if child is Node3D:
			var sub: Dictionary = _compute_mesh_aabb(child as Node3D, cur_xf)
			if bool(sub["valid"]):
				if not has_box:
					combined = sub["aabb"] as AABB
					has_box = true
				else:
					combined = combined.merge(sub["aabb"] as AABB)
	return { "valid": has_box, "aabb": combined }

func _load_glb_normalized(mid: String, target_span: float, sink_y: float = 0.15) -> Node3D:
	var abs_p: String = ProjectSettings.globalize_path("res://assets_3d/%s.glb" % mid)
	if not FileAccess.file_exists(abs_p):
		return null
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	if doc.append_from_file(abs_p, state) != OK:
		return null
	var inst: Node = doc.generate_scene(state)
	if not (inst is Node3D):
		return null
	var n3: Node3D = inst as Node3D
	var wrapper := Node3D.new()
	wrapper.add_child(n3)
	var res: Dictionary = _compute_mesh_aabb(n3)
	if bool(res["valid"]):
		var aabb: AABB = res["aabb"] as AABB
		var max_horiz: float = maxf(0.001, maxf(aabb.size.x, aabb.size.z))
		var sc: float = target_span / max_horiz
		n3.scale = Vector3.ONE * sc
		var center: Vector3 = aabb.get_center()
		n3.position = Vector3(-center.x * sc, -aabb.position.y * sc - sink_y, -center.z * sc)
	return wrapper

func _build_arena() -> void:
	battle_cam = Camera3D.new()
	battle_cam.fov = 42.0
	battle_cam.far = 420.0
	add_child(battle_cam)
	battle_cam.look_at_from_position(_default_cam_pos, _default_cam_target, Vector3.UP)

	var sun := DirectionalLight3D.new()
	sun.light_color = Color(1.0, 0.87, 0.72)
	sun.light_energy = 1.38
	sun.shadow_enabled = true
	sun.shadow_bias = 0.04
	sun.rotation_degrees = Vector3(-36.0, -40.0, 0.0)
	add_child(sun)

	# Expansive textured highland river valley floor + world collision layer 1
	var ground_body := StaticBody3D.new()
	ground_body.collision_layer = 1
	var gcol := CollisionShape3D.new()
	var gbox := BoxShape3D.new()
	gbox.size = Vector3(360.0, 0.4, 320.0)
	gcol.shape = gbox
	gcol.position = Vector3(0.0, -0.2, 0.0)
	ground_body.add_child(gcol)
	add_child(ground_body)

	var ground := MeshInstance3D.new()
	var gm := PlaneMesh.new()
	gm.size = Vector2(360.0, 320.0)
	ground.mesh = gm
	var gmat := StandardMaterial3D.new()
	gmat.albedo_texture = Vault.load_art_texture("assets/textures/micro/meadow-grass.webp")
	gmat.albedo_color = Color(0.50, 0.56, 0.46)
	gmat.uv1_scale = Vector3(36.0, 32.0, 1.0)
	gmat.roughness = 0.92
	ground.material_override = gmat
	add_child(ground)

	# Triplanar stone-gravel riverbanks (zero UV stretch)
	var bank_mat := StandardMaterial3D.new()
	bank_mat.albedo_texture = Vault.load_art_texture("assets/textures/micro/alpine-rock.webp")
	bank_mat.albedo_color = Color(0.46, 0.45, 0.42)
	bank_mat.uv1_triplanar = true
	bank_mat.uv1_scale = Vector3(0.28, 0.28, 0.28)
	bank_mat.roughness = 0.94
	for bz: float in [-6.8, 6.8]:
		var bank := MeshInstance3D.new()
		var bm := BoxMesh.new()
		bm.size = Vector3(360.0, 0.24, 3.6)
		bank.mesh = bm
		bank.material_override = bank_mat
		bank.position = Vector3(0.0, 0.04, bz)
		add_child(bank)

	# Distant alpine mountain wall encircling the valley horizon
	var ridge_mat := StandardMaterial3D.new()
	ridge_mat.albedo_texture = Vault.load_art_texture("assets/textures/micro/alpine-rock.webp")
	ridge_mat.albedo_color = Color(0.32, 0.35, 0.40)
	ridge_mat.roughness = 0.94
	var ridge_specs: Array = [
		[Vector3(-68, 12, -62), 28.0, 34.0],
		[Vector3(-24, 15, -72), 32.0, 42.0],
		[Vector3(28, 14, -68), 30.0, 38.0],
		[Vector3(72, 11, -56), 26.0, 32.0],
		[Vector3(-76, 10, -14), 24.0, 28.0],
		[Vector3(-72, 10, 32), 24.0, 28.0],
	]
	for spec: Variant in ridge_specs:
		var arr: Array = spec as Array
		var mtn := MeshInstance3D.new()
		var mm := CylinderMesh.new()
		var rad_r: float = float(arr[1])
		mm.top_radius = rad_r * 0.22
		mm.bottom_radius = rad_r
		mm.height = float(arr[2])
		mm.radial_segments = 9
		mtn.mesh = mm
		mtn.material_override = ridge_mat
		mtn.position = arr[0] as Vector3
		add_child(mtn)

	# Shimmering glacial river cutting beneath Greybridge
	var river := MeshInstance3D.new()
	var rm := BoxMesh.new()
	rm.size = Vector3(360.0, 0.16, 11.0)
	river.mesh = rm
	var rmat := StandardMaterial3D.new()
	rmat.albedo_color = Color(0.08, 0.18, 0.25)
	rmat.roughness = 0.14
	rmat.metallic = 0.30
	river.material_override = rmat
	river.position = Vector3(0.0, 0.06, 0.0)
	add_child(river)

	# Real 8K Blender Greybridge Crossing arch
	var bridge: Node3D = _load_glb_normalized("greybridge-crossing", 16.5, 0.35)
	if bridge != null:
		bridge.rotation_degrees = Vector3(0.0, 90.0, 0.0)
		add_child(bridge)

	# Real 8K Blender Watch Braziers flanking bridgeheads
	for bp: Vector3 in [Vector3(-4.4, 0.0, 7.2), Vector3(4.4, 0.0, 7.2), Vector3(-4.4, 0.0, -7.2), Vector3(4.4, 0.0, -7.2)]:
		var bz: Node3D = _load_glb_normalized("watch-brazier-heather", 1.15, 0.05)
		if bz != null:
			bz.position = bp
			add_child(bz)
		var bl := OmniLight3D.new()
		bl.light_color = Color(1.0, 0.60, 0.24)
		bl.light_energy = 2.6
		bl.omni_range = 12.0
		bl.position = bp + Vector3(0.0, 2.2, 0.0)
		add_child(bl)

	# Real 8K Blender Black Pines & Frontier Cairns framing battlefield flanks
	var pine_spots: Array[Vector3] = [
		Vector3(-22, 0, -14), Vector3(-16, 0, -19), Vector3(-28, 0, -24),
		Vector3(-19, 0, 15), Vector3(-26, 0, 11), Vector3(-31, 0, 19),
		Vector3(20, 0, -16), Vector3(26, 0, -22), Vector3(17, 0, -26),
		Vector3(22, 0, 14), Vector3(29, 0, 10), Vector3(19, 0, 21),
	]
	for p: Vector3 in pine_spots:
		var tree: Node3D = _load_glb_normalized("black-pine", 4.4, 0.15)
		if tree != null:
			tree.position = p
			tree.rotation_degrees.y = fmod(absf(p.x * 19.0 + p.z * 37.0), 360.0)
			add_child(tree)
	for cp2: Vector3 in [Vector3(-11.5, 0, 9.8), Vector3(11.5, 0, -9.8)]:
		var cairn: Node3D = _load_glb_normalized("frontier-cairn", 1.5, 0.10)
		if cairn != null:
			cairn.position = cp2
			add_child(cairn)

func start_battle(enemy_name: String) -> void:
	enemy_label = enemy_name
	_clear_units()
	current_order = "shieldwall"
	active = true
	visible = true
	battle_cam.look_at_from_position(_default_cam_pos, _default_cam_target, Vector3.UP)
	battle_cam.make_current()
	AudioManager.play_mood("war")
	AudioManager.play_sfx("war-horn")

	var idx: int = 0
	# 1. Grand Duke Eldar Garamov leading the Black Banner Vanguard at the South Bridgehead
	var eldar_data := UnitData.new()
	eldar_data.unit_id = "eldar_garamov"
	eldar_data.display_name = "Grand Duke Eldar Garamov"
	eldar_data.friendly = true
	eldar_data.character_glb = "res://assets/models/characters/char_eldar_garamov.glb"
	eldar_data.primary_weapon_id = CampaignState.equipped_right_weapon
	eldar_data.offhand_weapon_id = CampaignState.equipped_left_weapon
	eldar_data.armor_class = UnitData.ArmorClass.PLATE
	eldar_data.max_hp = 220.0
	eldar_data.move_speed = 5.4
	eldar_soldier = _spawn_soldier(eldar_data, Vector3(0.0, 0.0, 10.2), idx)
	idx += 1

	# 2. Black Banner Vanguard Halberdiers & Shieldwall (South Bank)
	var banner_positions: Array[Vector3] = [
		Vector3(-2.4, 0, 10.8), Vector3(2.4, 0, 10.8), Vector3(-1.3, 0, 12.6), Vector3(1.3, 0, 12.6),
		Vector3(-7.8, 0, 11.4), Vector3(-5.8, 0, 11.4), Vector3(-6.8, 0, 13.2)
	]
	for i: int in range(banner_positions.size()):
		var d := UnitData.new()
		d.unit_id = "black_banner_infantry"
		d.display_name = "Black Banner Man-at-Arms"
		d.friendly = true
		d.character_glb = "res://assets/models/characters/char_black_banner_infantry.glb"
		d.primary_weapon_id = "wpn_black_banner_halberd" if (i % 2 == 0) else "wpn_garamov_longsword"
		d.offhand_weapon_id = "wpn_war_standard" if (i == 0) else "wpn_kite_shield"
		d.armor_class = UnitData.ArmorClass.SHIELDWALL
		d.max_hp = 120.0
		_spawn_soldier(d, banner_positions[i], idx)
		idx += 1

	# 3. Blackthorne Siege Crossbowmen (South-East Flank)
	for pos_x: Vector3 in [Vector3(6.6, 0, 12.2), Vector3(8.6, 0, 12.6), Vector3(10.6, 0, 13.0)]:
		var cx := UnitData.new()
		cx.unit_id = "blackthorne_crossbow"
		cx.display_name = "Blackthorne Crossbowman"
		cx.friendly = true
		cx.character_glb = "res://assets/models/characters/char_blackthorne_crossbow.glb"
		cx.primary_weapon_id = "wpn_heavy_crossbow"
		cx.offhand_weapon_id = ""
		cx.armor_class = UnitData.ArmorClass.MAIL
		cx.max_hp = 85.0
		_spawn_soldier(cx, pos_x, idx)
		idx += 1

	# 4. Hostile Crimson Vanguard & Raiders (North Bank)
	var enemy_positions: Array[Vector3] = [
		Vector3(0.0, 0, -10.2), Vector3(-2.3, 0, -11.0), Vector3(2.3, 0, -11.0),
		Vector3(-1.4, 0, -12.8), Vector3(1.4, 0, -12.8),
		Vector3(-7.4, 0, -11.5), Vector3(-5.4, 0, -12.0),
		Vector3(6.4, 0, -11.8), Vector3(8.4, 0, -12.2), Vector3(10.2, 0, -12.8)
	]
	for j: int in range(enemy_positions.size()):
		var ed := UnitData.new()
		ed.unit_id = "hostile_vanguard"
		ed.display_name = "Hostile Frontier Vanguard"
		ed.friendly = false
		ed.character_glb = "res://assets/models/characters/char_hostile_vanguard.glb"
		ed.primary_weapon_id = "wpn_heavy_crossbow" if (j >= 8) else ("wpn_black_banner_halberd" if (j % 2 == 0) else "wpn_garamov_longsword")
		ed.offhand_weapon_id = "" if (j >= 8) else "wpn_kite_shield"
		ed.armor_class = UnitData.ArmorClass.MAIL
		ed.max_hp = 95.0
		ed.move_speed = 4.0
		var s: RiggedSoldier = _spawn_soldier(ed, enemy_positions[j], idx)
		s.rotation_degrees.y = 180.0
		idx += 1

func _spawn_soldier(data: UnitData, pos: Vector3, idx: int) -> RiggedSoldier:
	var s := RiggedSoldier.new()
	s.name = "Unit_%s_%d" % [data.unit_id, idx]
	s.position = pos
	add_child(s)
	s.configure(data, idx)
	soldiers.append(s)
	return s

func _clear_units() -> void:
	eldar_soldier = null
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s):
			s.queue_free()
	soldiers.clear()
	if token_manager != null:
		token_manager.clear_all()
	if vfx_pool != null:
		vfx_pool.reset_pool()

func end_battle_and_hide() -> void:
	active = false
	visible = false
	_clear_units()

func focus_socket_qa_camera() -> void:
	## Pauses motion & frames Eldar Garamov cleanly from 2.9m front-right to verify <0.05m gauntlet grip!
	if eldar_soldier == null or not is_instance_valid(eldar_soldier):
		return
	active = false
	eldar_soldier.position = Vector3(-4.5, 0.0, 11.5)
	eldar_soldier.rotation_degrees = Vector3(0.0, 25.0, 0.0)
	if eldar_soldier.rig != null:
		eldar_soldier.rig.play_anim(WeaponSocketRig.ANIM_GRIP, true)
	var ep: Vector3 = eldar_soldier.global_position
	var cam_pos: Vector3 = ep + Vector3(1.65, 1.32, 2.55)
	var look_at_pt: Vector3 = ep + Vector3(0.0, 0.98, 0.0)
	battle_cam.look_at_from_position(cam_pos, look_at_pt, Vector3.UP)
	battle_cam.make_current()

func restore_tactical_camera() -> void:
	battle_cam.look_at_from_position(_default_cam_pos, _default_cam_target, Vector3.UP)
	battle_cam.make_current()

func get_max_socket_grip_error() -> float:
	var worst: float = 0.0
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and s.rig != null:
			if s.rig.equipped_right != null:
				worst = maxf(worst, s.rig.measure_hand_to_weapon_distance("right"))
			if s.rig.equipped_left != null:
				worst = maxf(worst, s.rig.measure_hand_to_weapon_distance("left"))
	return worst

func issue_order(order_id: String) -> void:
	current_order = order_id
	if order_id == "charge":
		AudioManager.play_sfx("war-horn")
	elif order_id == "volley":
		_trigger_manual_volley()
		AudioManager.play_sfx("crossbow-volley")

func _trigger_manual_volley() -> void:
	var enemies: Array[RiggedSoldier] = []
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead and s.unit_data != null and not s.unit_data.friendly:
			enemies.append(s)
	if enemies.is_empty():
		return
	for s: RiggedSoldier in soldiers:
		if is_instance_valid(s) and not s.is_dead and s.unit_data != null and s.unit_data.friendly and s.unit_data.primary_weapon_id == "wpn_heavy_crossbow":
			var tgt: RiggedSoldier = enemies[randi() % enemies.size()]
			vfx_pool.spawn_bolt(
				s.global_position + Vector3(0.0, 1.45, 0.0),
				tgt.global_position + Vector3(0.0, 1.15, 0.0),
				func() -> void:
					if is_instance_valid(tgt):
						tgt.apply_damage(26.0, WeaponData.DamageType.ARMOR_PIERCING, vfx_pool, false)
			)

func get_summary_text() -> String:
	var f_hp: float = 0.0
	var e_hp: float = 0.0
	var f_alive: int = 0
	var e_alive: int = 0
	for s: RiggedSoldier in soldiers:
		if not is_instance_valid(s) or s.unit_data == null:
			continue
		if s.unit_data.friendly:
			f_hp += maxf(0.0, s.hp)
			if not s.is_dead:
				f_alive += 1
		else:
			e_hp += maxf(0.0, s.hp)
			if not s.is_dead:
				e_alive += 1
	return "Black Banner (%d warriors · %d HP)  |  %s (%d · %d HP)  |  Order: %s" % [f_alive, int(f_hp), enemy_label, e_alive, int(e_hp), current_order.to_upper()]

func _physics_process(delta: float) -> void:
	if not active:
		return
	_volley_timer += delta
	if _volley_timer >= 2.2:
		_volley_timer = 0.0
		_trigger_manual_volley()

	var alive_f: int = 0
	var alive_e: int = 0
	for s: RiggedSoldier in soldiers:
		if not is_instance_valid(s):
			continue
		s.step_ai(delta, soldiers, current_order, token_manager, vfx_pool)
		if not s.is_dead and s.unit_data != null:
			if s.unit_data.friendly:
				alive_f += 1
			else:
				alive_e += 1

	if alive_e == 0 or alive_f == 0:
		active = false
		var victory: bool = (alive_e == 0)
		var f_loss: int = 0
		var e_loss: int = 0
		for s: RiggedSoldier in soldiers:
			if not is_instance_valid(s) or s.unit_data == null:
				continue
			if s.is_dead:
				if s.unit_data.friendly:
					f_loss += 4
				else:
					e_loss += 6
		AudioManager.play_mood("campaign")
		battle_finished.emit(victory, enemy_label, f_loss, e_loss)
