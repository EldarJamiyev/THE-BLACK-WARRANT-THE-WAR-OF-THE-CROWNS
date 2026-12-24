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

func _build_arena() -> void:
	battle_cam = Camera3D.new()
	battle_cam.fov = 46.0
	add_child(battle_cam)
	battle_cam.look_at_from_position(Vector3(0.0, 26.0, 34.0), Vector3(0.0, 0.0, 0.0), Vector3.UP)

	var sun := DirectionalLight3D.new()
	sun.light_color = Color(1.0, 0.86, 0.72)
	sun.light_energy = 1.55
	sun.shadow_enabled = true
	sun.rotation_degrees = Vector3(-42.0, -35.0, 0.0)
	add_child(sun)

	# Ground snowy highland battlefield floor
	var ground := MeshInstance3D.new()
	var gm := PlaneMesh.new()
	gm.size = Vector2(96.0, 64.0)
	ground.mesh = gm
	var gmat := StandardMaterial3D.new()
	gmat.albedo_color = Color(0.24, 0.25, 0.23)
	gmat.roughness = 0.92
	ground.material_override = gmat
	add_child(ground)

	# Glacial river gorge cutting across the center
	var river := MeshInstance3D.new()
	var rm := BoxMesh.new()
	rm.size = Vector2(96.0, 10.5).x * Vector3(1, 0, 0) + Vector3(0, 0.16, 10.5)
	river.mesh = rm
	var rmat := StandardMaterial3D.new()
	rmat.albedo_color = Color(0.11, 0.23, 0.30)
	rmat.roughness = 0.15
	rmat.metallic = 0.25
	river.material_override = rmat
	river.position = Vector3(0.0, 0.04, 0.0)
	add_child(river)

	# Place real 8K Blender Greybridge Crossing arch spanning the river
	if ResourceLoader.exists("res://assets_3d/greybridge-crossing.glb"):
		var bridge_scene = load("res://assets_3d/greybridge-crossing.glb")
		if bridge_scene is PackedScene:
			var bridge: Node3D = bridge_scene.instantiate()
			bridge.scale = Vector3.ONE * 1.35
			bridge.rotation_degrees = Vector3(0.0, 90.0, 0.0)
			add_child(bridge)

	# Flank pines & basalt boundary cairns
	if ResourceLoader.exists("res://assets_3d/black-pine.glb"):
		var pine_scene = load("res://assets_3d/black-pine.glb")
		if pine_scene is PackedScene:
			for p in [Vector3(-24, 0, -14), Vector3(-18, 0, 15), Vector3(22, 0, -15), Vector3(25, 0, 14), Vector3(-28, 0, 6), Vector3(28, 0, -6)]:
				var tree: Node3D = pine_scene.instantiate()
				tree.position = p
				tree.scale = Vector3.ONE * 1.4
				add_child(tree)

func start_battle(enemy_name: String) -> void:
	enemy_label = enemy_name
	_clear_units()
	current_order = "shieldwall"
	active = true
	visible = true
	battle_cam.make_current()
	AudioManager.play_mood("war")
	AudioManager.play_sfx("war-horn")

	# Spawn 3 Friendly Black Banner / Warden Companies (South side)
	_spawn_company("Black Banner Vanguard", true, Vector3(0.0, 0.0, 14.0), 100, Color(0.10, 0.11, 0.13), Color(0.86, 0.70, 0.34))
	_spawn_company("Domain Shieldwall", true, Vector3(-10.0, 0.0, 16.0), 90, Color(0.18, 0.24, 0.30), Color(0.76, 0.65, 0.36))
	_spawn_company("Blackthorne Crossbows", true, Vector3(10.0, 0.0, 18.0), 75, Color(0.16, 0.15, 0.14), Color(0.84, 0.66, 0.30))

	# Spawn 3 Enemy Companies (North side)
	_spawn_company("Enemy Heavy Foot", false, Vector3(0.0, 0.0, -14.0), 95, Color(0.48, 0.14, 0.14), Color(0.85, 0.45, 0.35))
	_spawn_company("Enemy Raiders", false, Vector3(-11.0, 0.0, -16.0), 80, Color(0.42, 0.18, 0.12), Color(0.80, 0.40, 0.30))
	_spawn_company("Enemy Bowmen", false, Vector3(11.0, 0.0, -18.0), 70, Color(0.38, 0.16, 0.16), Color(0.75, 0.38, 0.28))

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

	# 12 individual 3D soldier figures inside the company block
	for gx in range(-2, 2):
		for gz in range(-1, 2):
			var sol := MeshInstance3D.new()
			var cm := CapsuleMesh.new()
			cm.radius = 0.22
			cm.height = 1.15
			sol.mesh = cm
			sol.material_override = bmat
			sol.position = Vector3(float(gx) * 0.85 + 0.4, 0.6, float(gz) * 0.85)
			root.add_child(sol)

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
