extends Node3D
## Battle3D — Real-Time 3D Tactical Battlefield (Alpine Pass & Dressed Stone Bridge)
## Features 3D shieldwall/charge formations, parabolic arrow volleys, war-horn audio & clean victory return.

signal battle_finished(victory: bool, enemy_name: String, friendly_losses: int, enemy_losses: int)

var battle_cam: Camera3D
var units: Array = []
var projectiles: Array = []
var current_order: String = "shieldwall"
var active: bool = false
var enemy_label: String = "Hostile Frontier Vanguard"
var _volley_timer: float = 0.0

func _ready() -> void:
	visible = false
	_build_arena()

func _compute_mesh_aabb(node: Node3D, parent_xf: Transform3D = Transform3D.IDENTITY) -> Dictionary:
	var has_box := false
	var combined := AABB()
	var cur_xf := parent_xf * node.transform
	if node is MeshInstance3D:
		var mi := node as MeshInstance3D
		if mi.mesh != null:
			var local_aabb := mi.mesh.get_aabb()
			for i in range(8):
				var corner := cur_xf * local_aabb.get_endpoint(i)
				if not has_box:
					combined = AABB(corner, Vector3.ZERO)
					has_box = true
				else:
					combined = combined.expand(corner)
	for child in node.get_children():
		if child is Node3D:
			var sub := _compute_mesh_aabb(child as Node3D, cur_xf)
			if sub["valid"]:
				if not has_box:
					combined = sub["aabb"]
					has_box = true
				else:
					combined = combined.merge(sub["aabb"])
	return { "valid": has_box, "aabb": combined }

func _load_glb_normalized(mid: String, target_span: float, sink_y: float = 0.15) -> Node3D:
	var abs_p := ProjectSettings.globalize_path("res://assets_3d/%s.glb" % mid)
	if not FileAccess.file_exists(abs_p):
		return null
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	if doc.append_from_file(abs_p, state) != OK:
		return null
	var inst := doc.generate_scene(state)
	if not (inst is Node3D):
		return null
	var n3 := inst as Node3D
	var wrapper := Node3D.new()
	wrapper.add_child(n3)
	var res := _compute_mesh_aabb(n3)
	if res["valid"]:
		var aabb: AABB = res["aabb"]
		var max_horiz := maxf(0.001, maxf(aabb.size.x, aabb.size.z))
		var sc := target_span / max_horiz
		n3.scale = Vector3.ONE * sc
		var center := aabb.get_center()
		n3.position = Vector3(-center.x * sc, -aabb.position.y * sc - sink_y, -center.z * sc)
	return wrapper

func _build_arena() -> void:
	battle_cam = Camera3D.new()
	battle_cam.fov = 42.0
	battle_cam.far = 420.0
	add_child(battle_cam)
	battle_cam.look_at_from_position(Vector3(24.0, 17.0, 26.0), Vector3(0.0, 1.4, 0.0), Vector3.UP)

	var sun := DirectionalLight3D.new()
	sun.light_color = Color(1.0, 0.87, 0.72)
	sun.light_energy = 1.38
	sun.shadow_enabled = true
	sun.shadow_bias = 0.04
	sun.rotation_degrees = Vector3(-36.0, -40.0, 0.0)
	add_child(sun)

	# Expansive textured highland river valley floor (no visible void edges!)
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

	# Sculpted stone-gravel riverbanks flanking the glacial gorge (triplanar PBR, zero UV stretch!)
	var bank_mat := StandardMaterial3D.new()
	bank_mat.albedo_texture = Vault.load_art_texture("assets/textures/micro/alpine-rock.webp")
	bank_mat.albedo_color = Color(0.46, 0.45, 0.42)
	bank_mat.uv1_triplanar = true
	bank_mat.uv1_scale = Vector3(0.28, 0.28, 0.28)
	bank_mat.roughness = 0.94
	for bz in [-6.8, 6.8]:
		var bank := MeshInstance3D.new()
		var bm := BoxMesh.new()
		bm.size = Vector3(360.0, 0.24, 3.6)
		bank.mesh = bm
		bank.material_override = bank_mat
		bank.position = Vector3(0.0, 0.04, bz)
		add_child(bank)

	# Distant alpine mountain wall encircling the northern valley horizon
	var ridge_mat := StandardMaterial3D.new()
	ridge_mat.albedo_texture = Vault.load_art_texture("assets/textures/micro/alpine-rock.webp")
	ridge_mat.albedo_color = Color(0.32, 0.35, 0.40)
	ridge_mat.roughness = 0.94
	var snow_cap_mat := StandardMaterial3D.new()
	snow_cap_mat.albedo_texture = Vault.load_art_texture("assets/textures/micro/alpine-snow.webp")
	snow_cap_mat.albedo_color = Color(0.76, 0.80, 0.86)
	snow_cap_mat.roughness = 0.88
	var ridge_specs := [
		[Vector3(-68, 12, -62), 28.0, 34.0],
		[Vector3(-24, 15, -72), 32.0, 42.0],
		[Vector3(28, 14, -68), 30.0, 38.0],
		[Vector3(72, 11, -56), 26.0, 32.0],
		[Vector3(-76, 10, -14), 24.0, 28.0],
		[Vector3(-72, 10, 32), 24.0, 28.0],
	]
	for spec in ridge_specs:
		var pos_r: Vector3 = spec[0]
		var rad_r: float = spec[1]
		var h_r: float = spec[2]
		var mtn := MeshInstance3D.new()
		var mm := CylinderMesh.new()
		mm.top_radius = rad_r * 0.22
		mm.bottom_radius = rad_r
		mm.height = h_r
		mm.radial_segments = 9
		mtn.mesh = mm
		mtn.material_override = ridge_mat
		mtn.position = pos_r
		add_child(mtn)

	# Shimmering glacial river cutting cleanly beneath Greybridge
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

	# Real 8K Blender Greybridge Crossing — normalized to 16.5m span across the 11m river!
	var bridge := _load_glb_normalized("greybridge-crossing", 16.5, 0.35)
	if bridge != null:
		bridge.rotation_degrees = Vector3(0.0, 90.0, 0.0)
		add_child(bridge)

	# Real 8K Blender Watch Braziers with warm firelight flanking the bridgeheads
	for bp in [Vector3(-4.4, 0.0, 7.2), Vector3(4.4, 0.0, 7.2), Vector3(-4.4, 0.0, -7.2), Vector3(4.4, 0.0, -7.2)]:
		var bz := _load_glb_normalized("watch-brazier-heather", 1.15, 0.05)
		if bz != null:
			bz.position = bp
			add_child(bz)
		var bl := OmniLight3D.new()
		bl.light_color = Color(1.0, 0.60, 0.24)
		bl.light_energy = 2.6
		bl.omni_range = 12.0
		bl.position = bp + Vector3(0, 2.2, 0)
		add_child(bl)

	# Real 8K Blender Black Pines & Frontier Cairns framing the battlefield flanks
	var pine_spots := [
		Vector3(-22, 0, -14), Vector3(-16, 0, -19), Vector3(-28, 0, -24),
		Vector3(-19, 0, 15), Vector3(-26, 0, 11), Vector3(-31, 0, 19),
		Vector3(20, 0, -16), Vector3(26, 0, -22), Vector3(17, 0, -26),
		Vector3(22, 0, 14), Vector3(29, 0, 10), Vector3(19, 0, 21),
		Vector3(-34, 0, -8), Vector3(34, 0, -9)
	]
	for p in pine_spots:
		var tree := _load_glb_normalized("black-pine", 4.4, 0.15)
		if tree != null:
			tree.position = p
			tree.rotation_degrees.y = fmod(abs(p.x * 19.0 + p.z * 37.0), 360.0)
			add_child(tree)
	for cp2 in [Vector3(-11.5, 0, 9.8), Vector3(11.5, 0, -9.8)]:
		var cairn := _load_glb_normalized("frontier-cairn", 1.5, 0.10)
		if cairn != null:
			cairn.position = cp2
			add_child(cairn)

func start_battle(enemy_name: String) -> void:
	enemy_label = enemy_name
	_clear_units()
	current_order = "shieldwall"
	active = true
	visible = true
	battle_cam.make_current()
	AudioManager.play_mood("war")
	AudioManager.play_sfx("war-horn")

	# Spawn 3 Friendly Black Banner / Warden Companies (South side of Greybridge)
	_spawn_company("Black Banner Vanguard", true, Vector3(0.0, 0.0, 12.0), 100, Color(0.10, 0.11, 0.14), Color(0.88, 0.72, 0.34))
	_spawn_company("Domain Shieldwall", true, Vector3(-9.5, 0.0, 13.5), 90, Color(0.16, 0.22, 0.28), Color(0.78, 0.66, 0.36))
	_spawn_company("Blackthorne Crossbows", true, Vector3(9.5, 0.0, 14.5), 75, Color(0.16, 0.15, 0.14), Color(0.84, 0.66, 0.30))

	# Spawn 3 Enemy Companies (North side of Greybridge)
	_spawn_company("Enemy Heavy Foot", false, Vector3(0.0, 0.0, -12.0), 95, Color(0.52, 0.14, 0.14), Color(0.90, 0.42, 0.30))
	_spawn_company("Enemy Raiders", false, Vector3(-9.5, 0.0, -13.5), 80, Color(0.45, 0.18, 0.12), Color(0.84, 0.38, 0.26))
	_spawn_company("Enemy Bowmen", false, Vector3(9.5, 0.0, -14.5), 70, Color(0.40, 0.16, 0.16), Color(0.78, 0.36, 0.26))
	_fire_volley(true)
	_fire_volley(false)

func _clear_units() -> void:
	for u in units:
		if is_instance_valid(u["node"]):
			u["node"].queue_free()
	units.clear()
	for p in projectiles:
		if is_instance_valid(p["node"]):
			p["node"].queue_free()
	projectiles.clear()

func _spawn_company(title: String, friendly: bool, pos: Vector3, hp: int, body_col: Color, trim_col: Color) -> void:
	var root := Node3D.new()
	root.position = pos
	var bmat := StandardMaterial3D.new()
	bmat.albedo_color = body_col
	bmat.metallic = 0.55 if friendly else 0.35
	bmat.roughness = 0.45

	var tmat := StandardMaterial3D.new()
	tmat.albedo_color = trim_col
	tmat.emission_enabled = true
	tmat.emission = trim_col * 0.25

	var steel_mat := StandardMaterial3D.new()
	steel_mat.albedo_color = Color(0.68, 0.70, 0.74)
	steel_mat.metallic = 0.85
	steel_mat.roughness = 0.30

	# 12 articulated medieval men-at-arms (armoured torso + steel helm + kite shield + angled pike)
	for gx in range(-2, 2):
		for gz in range(-1, 2):
			var sx := float(gx) * 0.92 + 0.45
			var sz := float(gz) * 0.92

			var torso := MeshInstance3D.new()
			var tm := CylinderMesh.new()
			tm.top_radius = 0.20
			tm.bottom_radius = 0.24
			tm.height = 1.05
			tm.radial_segments = 8
			torso.mesh = tm
			torso.material_override = bmat
			torso.position = Vector3(sx, 0.56, sz)
			root.add_child(torso)

			var helm := MeshInstance3D.new()
			var hm := SphereMesh.new()
			hm.radius = 0.16
			hm.height = 0.32
			helm.mesh = hm
			helm.material_override = steel_mat
			helm.position = Vector3(sx, 1.24, sz)
			root.add_child(helm)

			var shield := MeshInstance3D.new()
			var shm := BoxMesh.new()
			shm.size = Vector3(0.46, 0.68, 0.08)
			shield.mesh = shm
			shield.material_override = tmat
			shield.position = Vector3(sx, 0.68, sz + (-0.28 if friendly else 0.28))
			root.add_child(shield)

			var spear := MeshInstance3D.new()
			var spm := CylinderMesh.new()
			spm.top_radius = 0.022
			spm.bottom_radius = 0.028
			spm.height = 2.65
			spear.mesh = spm
			spear.material_override = steel_mat
			spear.position = Vector3(sx + 0.24, 1.32, sz)
			spear.rotation_degrees.x = -12.0 if friendly else 12.0
			root.add_child(spear)

	var flag := MeshInstance3D.new()
	var fm := BoxMesh.new()
	fm.size = Vector3(1.4, 0.85, 0.06)
	flag.mesh = fm
	flag.material_override = tmat
	flag.position = Vector3(0.0, 2.5, 0.0)
	root.add_child(flag)

	add_child(root)
	units.append({
		"title": title,
		"friendly": friendly,
		"node": root,
		"hp": float(hp),
		"max_hp": float(hp),
		"speed": 4.4 if friendly else 3.8
	})

func issue_order(order_id: String) -> void:
	current_order = order_id
	if order_id == "charge":
		AudioManager.play_sfx("war-horn")
	elif order_id == "volley":
		_fire_volley(true)
		AudioManager.play_sfx("crossbow-volley")

func _fire_volley(from_friendly: bool) -> void:
	var shooters := units.filter(func(u): return u["friendly"] == from_friendly and u["hp"] > 0.0)
	var targets := units.filter(func(u): return u["friendly"] != from_friendly and u["hp"] > 0.0)
	if shooters.is_empty() or targets.is_empty():
		return
	var s = shooters[randi() % shooters.size()]
	var t = targets[randi() % targets.size()]
	var arrow := MeshInstance3D.new()
	var am := SphereMesh.new()
	am.radius = 0.16
	arrow.mesh = am
	var amat := StandardMaterial3D.new()
	amat.albedo_color = Color(0.98, 0.82, 0.44) if from_friendly else Color(0.95, 0.42, 0.34)
	amat.emission_enabled = true
	amat.emission = amat.albedo_color * 1.4
	arrow.material_override = amat
	add_child(arrow)
	projectiles.append({
		"node": arrow,
		"start": s["node"].position + Vector3(0, 1.5, 0),
		"end": t["node"].position + Vector3(0, 1.0, 0),
		"t": 0.0,
		"target": t,
		"dmg": 14.0 if from_friendly else 8.0
	})

func get_summary_text() -> String:
	var f_hp := 0.0
	var e_hp := 0.0
	for u in units:
		if u["friendly"]:
			f_hp += maxf(0.0, u["hp"])
		else:
			e_hp += maxf(0.0, u["hp"])
	return "Black Banner Strength: %d  |  %s: %d  |  Order: %s" % [int(f_hp), enemy_label, int(e_hp), current_order.to_upper()]

func _process(delta: float) -> void:
	if not active:
		return

	_volley_timer += delta
	if _volley_timer >= 1.6:
		_volley_timer = 0.0
		_fire_volley(true)
		_fire_volley(false)

	# Update parabolic projectiles
	for i in range(projectiles.size() - 1, -1, -1):
		var p: Dictionary = projectiles[i]
		p["t"] += delta * 1.4
		if p["t"] >= 1.0:
			var tgt: Dictionary = p["target"]
			tgt["hp"] = maxf(0.0, tgt["hp"] - float(p["dmg"]))
			p["node"].queue_free()
			projectiles.remove_at(i)
		else:
			var u_t: float = p["t"]
			var pos: Vector3 = p["start"].lerp(p["end"], u_t)
			pos.y += sin(u_t * PI) * 7.5
			p["node"].position = pos

	var alive_f := 0
	var alive_e := 0
	for u in units:
		if u["hp"] <= 0.0:
			u["node"].visible = false
			continue
		if u["friendly"]:
			alive_f += 1
		else:
			alive_e += 1
		# Find nearest opponent
		var best_opp = null
		var best_d := 999.0
		for o in units:
			if o["friendly"] == u["friendly"] or o["hp"] <= 0.0:
				continue
			var d: float = u["node"].position.distance_to(o["node"].position)
			if d < best_d:
				best_d = d
				best_opp = o
		if best_opp != null:
			if best_d > 3.2:
				var move_mult := 0.25 if (u["friendly"] and current_order == "hold") else (1.45 if (u["friendly"] and current_order == "charge") else 0.85)
				var dir: Vector3 = (best_opp["node"].position - u["node"].position).normalized()
				u["node"].position += dir * float(u["speed"]) * move_mult * delta
			else:
				# Grounded melee clash (Eldar Black Banner peak-human discipline gives shieldwall/charge edge)
				var atk := (16.5 if current_order == "charge" else 13.0) if u["friendly"] else (7.5 if current_order == "shieldwall" else 11.0)
				best_opp["hp"] = maxf(0.0, best_opp["hp"] - atk * delta)

	if alive_e == 0 or alive_f == 0:
		active = false
		var victory := alive_e == 0
		var f_loss := 0
		var e_loss := 0
		for u in units:
			var lost := int(u["max_hp"] - maxf(0.0, u["hp"]))
			if u["friendly"]:
				f_loss += lost / 4
			else:
				e_loss += lost
		AudioManager.play_sfx("shieldwall-clash")
		battle_finished.emit(victory, enemy_label, f_loss, e_loss)

func end_battle_and_hide() -> void:
	active = false
	visible = false
	_clear_units()
