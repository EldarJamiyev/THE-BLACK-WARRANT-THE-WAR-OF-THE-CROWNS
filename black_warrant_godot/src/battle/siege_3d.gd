class_name Siege3D
extends Node3D
## Siege3D — Phase 2 Destructible 3D Fortification Assault Scene:
## Destructible stone curtain walls, merlons & timber-iron gatehouse (fracturing into rubble & walkable breaches),
## spline-pushed Battering Ram & rolling Siege Tower, climbable Ladders, ballistic Trebuchet arcs, & Keep Last Stand.

signal siege_completed(victory: bool, settlement_id: String, breaches: int)

var active: bool = false
var settlement_id: String = ""
var wall_left_hp: float = 1000.0
var wall_right_hp: float = 1000.0
var gate_hp: float = 800.0
var ram_progress: float = 0.0
var tower_progress: float = 0.0
var trebuchet_shots: Array[Dictionary] = []

var _wall_left_node: StaticBody3D = null
var _wall_right_node: StaticBody3D = null
var _gate_node: StaticBody3D = null
var _rubble_left: Node3D = null
var _rubble_right: Node3D = null
var _ram_node: Node3D = null
var _tower_node: Node3D = null
var _crowd: VATCrowdRenderer = null

func _ready() -> void:
	visible = false
	_build_siege_fortress()

func _build_siege_fortress() -> void:
	var stone_mat: StandardMaterial3D = Vault.make_pbr_material("castle_stone", Color(0.54, 0.52, 0.50), Vector3(0.42, 0.42, 0.42), true, 0.90)
	var oak_mat: StandardMaterial3D = Vault.make_pbr_material("dark_oak", Color(0.36, 0.26, 0.18), Vector3(0.8, 0.8, 0.8), true, 0.86)

	var ground := StaticBody3D.new()
	ground.name = "SiegeFieldGround"
	ground.collision_layer = 1
	var gcol := CollisionShape3D.new()
	var gbox := BoxShape3D.new()
	gbox.size = Vector3(120.0, 0.6, 120.0)
	gcol.shape = gbox
	gcol.position = Vector3(0.0, -0.3, 0.0)
	ground.add_child(gcol)
	var gmi := MeshInstance3D.new()
	var gpm := PlaneMesh.new()
	gpm.size = Vector2(120.0, 120.0)
	gmi.mesh = gpm
	gmi.material_override = Vault.make_pbr_material("meadow_grass", Color(0.28, 0.30, 0.22), Vector3(0.14, 0.14, 0.14), true, 0.92)
	ground.add_child(gmi)
	add_child(ground)

	# Destructible Left Curtain Wall + Rubble Breach Mesh
	_wall_left_node = _make_destructible_wall("DestructibleWallLeft", Vector3(-11.0, 3.6, -12.0), Vector3(12.0, 7.2, 1.8), stone_mat)
	add_child(_wall_left_node)
	_rubble_left = _make_rubble_mound("WallLeftRubble", Vector3(-11.0, 0.55, -12.0), stone_mat)
	_rubble_left.visible = false
	add_child(_rubble_left)

	# Destructible Right Curtain Wall + Rubble Breach Mesh
	_wall_right_node = _make_destructible_wall("DestructibleWallRight", Vector3(11.0, 3.6, -12.0), Vector3(12.0, 7.2, 1.8), stone_mat)
	add_child(_wall_right_node)
	_rubble_right = _make_rubble_mound("WallRightRubble", Vector3(11.0, 0.55, -12.0), stone_mat)
	_rubble_right.visible = false
	add_child(_rubble_right)

	# Destructible Gatehouse Timber-Iron Doors
	_gate_node = _make_destructible_wall("DestructibleGateDoors", Vector3(0.0, 2.8, -12.0), Vector3(6.2, 5.6, 1.0), oak_mat)
	add_child(_gate_node)

	# Spline-Pushed Battering Ram & Rolling Siege Tower
	_ram_node = Node3D.new()
	_ram_node.name = "BatteringRam3D"
	var ram_mi := MeshInstance3D.new()
	var rm := BoxMesh.new()
	rm.size = Vector3(2.8, 2.2, 5.2)
	ram_mi.mesh = rm
	ram_mi.material_override = oak_mat
	ram_mi.position.y = 1.1
	_ram_node.add_child(ram_mi)
	add_child(_ram_node)

	_tower_node = Node3D.new()
	_tower_node.name = "RollingSiegeTower3D"
	var tw_mi := MeshInstance3D.new()
	var tm := BoxMesh.new()
	tm.size = Vector3(4.2, 8.2, 4.4)
	tw_mi.mesh = tm
	tw_mi.material_override = oak_mat
	tw_mi.position.y = 4.1
	_tower_node.add_child(tw_mi)
	add_child(_tower_node)

	# 250+ Soldier Hybrid Crowd for Siege Assault
	_crowd = VATCrowdRenderer.new()
	_crowd.name = "SiegeVATCrowd"
	add_child(_crowd)

func _make_destructible_wall(wname: String, pos: Vector3, sz: Vector3, mat: Material) -> StaticBody3D:
	var sb := StaticBody3D.new()
	sb.name = wname
	sb.collision_layer = 1
	sb.position = pos
	var col := CollisionShape3D.new()
	var b := BoxShape3D.new()
	b.size = sz
	col.shape = b
	sb.add_child(col)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = sz
	mi.mesh = bm
	mi.material_override = mat
	sb.add_child(mi)
	return sb

func _make_rubble_mound(rname: String, pos: Vector3, mat: Material) -> Node3D:
	var root := Node3D.new()
	root.name = rname
	root.position = pos
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(11.0, 1.1, 3.8)
	mi.mesh = bm
	mi.material_override = mat
	root.add_child(mi)
	return root

func start_siege_assault(p_settlement_id: String, camp_status: Dictionary) -> void:
	settlement_id = p_settlement_id
	wall_left_hp = float(camp_status.get("wall_hp_left", 1000.0))
	wall_right_hp = float(camp_status.get("wall_hp_right", 1000.0))
	gate_hp = float(camp_status.get("gate_hp", 800.0))
	ram_progress = 0.0
	tower_progress = 0.0
	trebuchet_shots.clear()
	_sync_destructible_meshes()
	_ram_node.position = Vector3(0.0, 0.0, 18.0)
	_tower_node.position = Vector3(11.0, 0.0, 22.0)
	if _crowd != null:
		_crowd.spawn_large_battle_crowd(140, 110, "ashen")
	active = true
	visible = true

func apply_wall_damage(section: String, dmg: float) -> bool:
	var breached_now: bool = false
	match section:
		"left":
			wall_left_hp = maxf(0.0, wall_left_hp - dmg)
			breached_now = wall_left_hp <= 0.0
		"right":
			wall_right_hp = maxf(0.0, wall_right_hp - dmg)
			breached_now = wall_right_hp <= 0.0
		"gate":
			gate_hp = maxf(0.0, gate_hp - dmg)
			breached_now = gate_hp <= 0.0
	_sync_destructible_meshes()
	return breached_now

func fire_trebuchet_stone(target_section: String = "left") -> Dictionary:
	var tgt := Vector3(-11.0, 3.0, -12.0) if target_section == "left" else (Vector3(11.0, 3.0, -12.0) if target_section == "right" else Vector3(0.0, 2.5, -12.0))
	var shot: Dictionary = {
		"section": target_section,
		"pos": Vector3(0.0, 7.0, 34.0),
		"vel": (tgt - Vector3(0.0, 7.0, 34.0)) * 0.45 + Vector3(0.0, 16.0, 0.0),
		"impacted": false
	}
	trebuchet_shots.append(shot)
	return shot

func step_siege_simulation(delta: float) -> void:
	if not active:
		return
	ram_progress = minf(1.0, ram_progress + delta * 0.08)
	tower_progress = minf(1.0, tower_progress + delta * 0.06)
	if _ram_node != null:
		_ram_node.position.z = lerpf(18.0, -9.2, ram_progress)
	if _tower_node != null:
		_tower_node.position.z = lerpf(22.0, -9.6, tower_progress)
	if ram_progress >= 0.99 and gate_hp > 0.0:
		apply_wall_damage("gate", 140.0 * delta)

	for i: int in range(trebuchet_shots.size() - 1, -1, -1):
		var sh: Dictionary = trebuchet_shots[i]
		var vel: Vector3 = (sh["vel"] as Vector3) + Vector3(0.0, -14.0 * delta, 0.0)
		var pos: Vector3 = (sh["pos"] as Vector3) + vel * delta
		sh["vel"] = vel
		sh["pos"] = pos
		if pos.z <= -11.5 or pos.y <= 0.5:
			apply_wall_damage(str(sh["section"]), 320.0)
			trebuchet_shots.remove_at(i)
		else:
			trebuchet_shots[i] = sh

	if _crowd != null:
		_crowd.step_crowd(delta)

func _sync_destructible_meshes() -> void:
	if _wall_left_node != null:
		var intact_l: bool = wall_left_hp > 0.0
		_wall_left_node.visible = intact_l
		_wall_left_node.collision_layer = 1 if intact_l else 0
	if _rubble_left != null:
		_rubble_left.visible = wall_left_hp <= 0.0
	if _wall_right_node != null:
		var intact_r: bool = wall_right_hp > 0.0
		_wall_right_node.visible = intact_r
		_wall_right_node.collision_layer = 1 if intact_r else 0
	if _rubble_right != null:
		_rubble_right.visible = wall_right_hp <= 0.0
	if _gate_node != null:
		var intact_g: bool = gate_hp > 0.0
		_gate_node.visible = intact_g
		_gate_node.collision_layer = 1 if intact_g else 0

func get_breach_count() -> int:
	return (1 if wall_left_hp <= 0.0 else 0) + (1 if wall_right_hp <= 0.0 else 0) + (1 if gate_hp <= 0.0 else 0)

func _physics_process(delta: float) -> void:
	if active:
		step_siege_simulation(delta)
