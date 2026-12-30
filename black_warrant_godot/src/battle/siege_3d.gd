class_name Siege3D
extends Node3D
## Siege3D — Phase 2 Destructible 3D Fortification Assault & Defense Scene (ZERO Primitive Stubs).
## Loads sculpted Wave 6 PBR siege GLBs (siege_trebuchet/ram/tower.glb), beveled ArrayMesh walls,
## collapse chunks (2.0s sleep + dust + NavMesh breach links), defense oil/onager/ladders & VAT crowd.

signal siege_completed(victory: bool, settlement_id: String, breaches: int)
signal siege_result_ready(result: Dictionary)

const OIL_COOLDOWN_SEC: float = 12.0
const OIL_DAMAGE: float = 185.0
const ONAGER_COOLDOWN_SEC: float = 5.5
const ONAGER_DAMAGE: float = 160.0

var active: bool = false
var defense_mode: bool = false
var settlement_id: String = ""
var wall_left_hp: float = 1000.0
var wall_right_hp: float = 1000.0
var gate_hp: float = 800.0
var keep_stand_hp: float = 600.0
var keep_captured: bool = false
var attacker_wave_hp: float = 1200.0
var gatehouse_oil_cd: float = 0.0
var onager_cd: float = 0.0
var ladder_climbers: Array[int] = [4, 4]
var ram_progress: float = 0.0
var tower_progress: float = 0.0
var drawbridge_lowered: bool = false
var ladders_raised: bool = false
var trebuchet_shots: Array[Dictionary] = []
var active_breach_links: Array[String] = []
var loaded_engine_glbs: Dictionary = {"trebuchet": false, "ram": false, "tower": false}

var _stone_mat: StandardMaterial3D = null
var _oak_mat: StandardMaterial3D = null
var _wall_left_node: StaticBody3D = null
var _wall_right_node: StaticBody3D = null
var _gate_node: StaticBody3D = null
var _rubble_left: Node3D = null
var _rubble_right: Node3D = null
var _trebuchet_node: Node3D = null
var _trebuchet_arm_kick: float = 0.0
var _ram_node: Node3D = null
var _tower_node: Node3D = null
var _drawbridge_pivot: Node3D = null
var _ladder_nodes: Array[Node3D] = []
var _dust_left: GPUParticles3D = null
var _dust_right: GPUParticles3D = null
var _dust_gate: GPUParticles3D = null
var _oil_fx: GPUParticles3D = null
var _fracture_chunks: Array[Dictionary] = []
var _nav_region: NavigationRegion3D = null
var _crowd: VATCrowdRenderer = null
var _boulder_mesh: ArrayMesh = null
var _spawned_sections: Dictionary = {}

func _ready() -> void:
	visible = false
	_build_siege_fortress()

func _build_siege_fortress() -> void:
	_stone_mat = Vault.make_pbr_material("castle_stone", Color(0.54, 0.52, 0.50), Vector3(0.42, 0.42, 0.42), true, 0.90)
	_oak_mat = Vault.make_pbr_material("dark_oak", Color(0.36, 0.26, 0.18), Vector3(0.8, 0.8, 0.8), true, 0.86)
	_boulder_mesh = DestructibleFortification.build_boulder_mesh(0.52)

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

	_wall_left_node = _make_section("DestructibleWallLeft", Vector3(-11.0, 3.6, -12.0), Vector3(12.0, 7.2, 1.8), DestructibleFortification.build_curtain_wall_mesh(Vector3(12.0, 7.2, 1.8), true), _stone_mat)
	add_child(_wall_left_node)
	_rubble_left = _make_rubble("WallLeftRubble", Vector3(-11.0, 0.0, -12.0), 11.0, 1.15, 3.8)
	add_child(_rubble_left)
	_dust_left = DestructibleFortification.create_soft_dust_plume(Vector3(-11.0, 2.2, -12.0))
	add_child(_dust_left)

	_wall_right_node = _make_section("DestructibleWallRight", Vector3(11.0, 3.6, -12.0), Vector3(12.0, 7.2, 1.8), DestructibleFortification.build_curtain_wall_mesh(Vector3(12.0, 7.2, 1.8), true), _stone_mat)
	add_child(_wall_right_node)
	_rubble_right = _make_rubble("WallRightRubble", Vector3(11.0, 0.0, -12.0), 11.0, 1.15, 3.8)
	add_child(_rubble_right)
	_dust_right = DestructibleFortification.create_soft_dust_plume(Vector3(11.0, 2.2, -12.0))
	add_child(_dust_right)

	_gate_node = _make_section("DestructibleGateDoors", Vector3(0.0, 2.8, -12.0), Vector3(6.2, 5.6, 1.0), DestructibleFortification.build_gate_doors_mesh(Vector3(6.2, 5.6, 1.0)), _oak_mat)
	add_child(_gate_node)
	_dust_gate = DestructibleFortification.create_soft_dust_plume(Vector3(0.0, 2.0, -12.0))
	add_child(_dust_gate)
	_oil_fx = DestructibleFortification.create_burning_oil_fx(Vector3(0.0, 5.2, -10.8))
	add_child(_oil_fx)

	_build_sculpted_engines()

	for lx: float in [-13.8, -8.2]:
		var lad := Node3D.new()
		lad.name = "SiegeLadder_%.1f" % lx
		lad.position = Vector3(lx, 0.0, -9.8)
		lad.rotation_degrees.x = 84.0
		var lmi := MeshInstance3D.new()
		lmi.mesh = DestructibleFortification.build_ladder_mesh(7.4, 0.92)
		lmi.material_override = _oak_mat
		lad.add_child(lmi)
		add_child(lad)
		_ladder_nodes.append(lad)

	_nav_region = NavigationRegion3D.new()
	_nav_region.name = "SiegeNavRegion3D"
	add_child(_nav_region)
	_rebuild_navmesh_breach_links()

	_crowd = VATCrowdRenderer.new()
	_crowd.name = "SiegeVATCrowd"
	add_child(_crowd)

func _load_engine_slot(slot_name: String, key: String, glb_path: String, fallback_mesh: ArrayMesh, pos: Vector3 = Vector3.ZERO) -> Node3D:
	var node := Node3D.new()
	node.name = slot_name; node.position = pos
	var glb: Node3D = DestructibleFortification.load_sculpted_siege_glb(glb_path)
	loaded_engine_glbs[key] = glb != null
	if glb != null:
		node.add_child(glb)
	else:
		var fb := MeshInstance3D.new(); fb.mesh = fallback_mesh; fb.material_override = _oak_mat; node.add_child(fb)
	add_child(node)
	return node

func _build_sculpted_engines() -> void:
	_trebuchet_node = _load_engine_slot("CounterweightTrebuchet3D", "trebuchet", DestructibleFortification.SIEGE_TREBUCHET_GLB, DestructibleFortification.build_battering_ram_mesh(), Vector3(0.0, 0.0, 32.0))
	_ram_node = _load_engine_slot("BatteringRam3D", "ram", DestructibleFortification.SIEGE_RAM_GLB, DestructibleFortification.build_battering_ram_mesh())
	_tower_node = _load_engine_slot("RollingSiegeTower3D", "tower", DestructibleFortification.SIEGE_TOWER_GLB, DestructibleFortification.build_siege_tower_mesh())
	_drawbridge_pivot = Node3D.new()
	_drawbridge_pivot.name = "SiegeTowerDrawbridgePivot"
	_drawbridge_pivot.position = Vector3(0.0, 7.2, -2.1); _drawbridge_pivot.rotation_degrees.x = 78.0
	var db_mi := MeshInstance3D.new(); db_mi.mesh = DestructibleFortification.build_drawbridge_mesh(3.6, 4.2); db_mi.material_override = _oak_mat
	_drawbridge_pivot.add_child(db_mi); _tower_node.add_child(_drawbridge_pivot)

func _make_section(wname: String, pos: Vector3, col_sz: Vector3, mesh: ArrayMesh, mat: Material) -> StaticBody3D:
	var sb := StaticBody3D.new()
	sb.name = wname; sb.collision_layer = 1; sb.position = pos
	var col := CollisionShape3D.new()
	var b := BoxShape3D.new(); b.size = col_sz; col.shape = b; sb.add_child(col)
	var mi := MeshInstance3D.new(); mi.mesh = mesh; mi.material_override = mat; sb.add_child(mi)
	return sb

func _make_rubble(rname: String, pos: Vector3, span_x: float, h: float, depth_z: float) -> Node3D:
	var root := Node3D.new()
	root.name = rname; root.position = pos; root.visible = false
	var mi := MeshInstance3D.new()
	mi.mesh = DestructibleFortification.build_rubble_mound_mesh(span_x, h, depth_z)
	mi.material_override = _stone_mat
	root.add_child(mi)
	return root

func start_siege_assault(p_settlement_id: String, camp_status: Dictionary = {}) -> void:
	defense_mode = false
	_reset_common_siege(p_settlement_id, camp_status)

func start_siege_from_snapshot(camp_state: Dictionary) -> void:
	start_siege_assault(str(camp_state.get("settlement_id", "unknown_hold")), camp_state)

func start_siege_defense(camp_state: Dictionary) -> void:
	defense_mode = true
	var sid: String = str(camp_state.get("settlement_id", "blackthorne_keep"))
	_reset_common_siege(sid, camp_state)
	attacker_wave_hp = maxf(400.0, float(camp_state.get("attacker_strength", 220)) * 5.0)
	gatehouse_oil_cd = 0.0
	onager_cd = 0.0
	ladder_climbers = [4, 4]
	raise_siege_ladders()

func _reset_common_siege(p_settlement_id: String, camp_status: Dictionary) -> void:
	settlement_id = p_settlement_id
	wall_left_hp = float(camp_status.get("wall_hp_left", 1000.0))
	wall_right_hp = float(camp_status.get("wall_hp_right", 1000.0))
	gate_hp = float(camp_status.get("gate_hp", 800.0))
	keep_stand_hp = 600.0; keep_captured = false
	ram_progress = 0.0; tower_progress = 0.0
	drawbridge_lowered = false; ladders_raised = false
	_trebuchet_arm_kick = 0.0
	trebuchet_shots.clear(); _spawned_sections.clear(); _clear_fracture_chunks()
	if _drawbridge_pivot != null: _drawbridge_pivot.rotation_degrees.x = 78.0
	for lad: Node3D in _ladder_nodes:
		if is_instance_valid(lad): lad.rotation_degrees.x = 84.0
	if _ram_node != null: _ram_node.position = Vector3(0.0, 0.0, 18.0)
	if _tower_node != null: _tower_node.position = Vector3(11.0, 0.0, 22.0)
	_sync_destructible_meshes()
	if _crowd != null: _crowd.spawn_large_battle_crowd(140, 110, "ashen")
	active = true; visible = true

func raise_siege_ladders() -> bool:
	ladders_raised = true
	for lad: Node3D in _ladder_nodes:
		if is_instance_valid(lad): lad.rotation_degrees.x = -14.0
	return true

func fire_defensive_onager(target_pos: Vector3) -> Dictionary:
	if not defense_mode or not active or onager_cd > 0.0:
		return {"ok": false, "reason": "cooldown_or_inactive"}
	onager_cd = ONAGER_COOLDOWN_SEC
	var origin := Vector3(0.0, 8.2, -12.0)
	var bnode := MeshInstance3D.new()
	bnode.mesh = _boulder_mesh; bnode.material_override = _stone_mat; bnode.position = origin
	add_child(bnode)
	var shot: Dictionary = {
		"section": "attackers", "pos": origin, "defensive": true,
		"vel": (target_pos - origin) * 0.55 + Vector3(0.0, 14.0, 0.0), "node": bnode
	}
	trebuchet_shots.append(shot)
	attacker_wave_hp = maxf(0.0, attacker_wave_hp - ONAGER_DAMAGE)
	DestructibleFortification.trigger_phantom_punch(self, 0.42, "onager_fire")
	_check_defense_victory()
	return {"ok": true, "damage": ONAGER_DAMAGE, "attacker_wave_hp": attacker_wave_hp}

func release_gatehouse_oil() -> Dictionary:
	if not defense_mode or not active or gatehouse_oil_cd > 0.0:
		return {"ok": false, "reason": "cooldown_or_inactive", "cooldown": gatehouse_oil_cd}
	gatehouse_oil_cd = OIL_COOLDOWN_SEC
	if _oil_fx != null and is_instance_valid(_oil_fx):
		_oil_fx.restart(); _oil_fx.emitting = true
	attacker_wave_hp = maxf(0.0, attacker_wave_hp - OIL_DAMAGE)
	DestructibleFortification.trigger_phantom_punch(self, 0.35, "gatehouse_oil")
	_check_defense_victory()
	return {"ok": true, "damage": OIL_DAMAGE, "cooldown": gatehouse_oil_cd, "attacker_wave_hp": attacker_wave_hp}

func repel_ladder_climbers(ladder_idx: int) -> Dictionary:
	if not defense_mode or not active or ladder_idx < 0 or ladder_idx >= ladder_climbers.size():
		return {"ok": false, "repelled": 0}
	var knocked: int = ladder_climbers[ladder_idx]
	ladder_climbers[ladder_idx] = 0
	if ladder_idx < _ladder_nodes.size() and is_instance_valid(_ladder_nodes[ladder_idx]):
		_ladder_nodes[ladder_idx].rotation_degrees.x = 84.0
	var dmg: float = float(knocked) * 35.0
	attacker_wave_hp = maxf(0.0, attacker_wave_hp - dmg)
	_check_defense_victory()
	return {"ok": true, "ladder_idx": ladder_idx, "repelled": knocked, "damage": dmg, "attacker_wave_hp": attacker_wave_hp}

func resolve_defense_counter_charge(victory: bool) -> Dictionary:
	active = false
	var res: Dictionary = {"victory": victory, "defense_mode": true, "settlement_id": settlement_id, "breaches": get_breach_count(), "attacker_wave_hp": attacker_wave_hp}
	siege_completed.emit(victory, settlement_id, get_breach_count())
	siege_result_ready.emit(res)
	return res

func _check_defense_victory() -> void:
	if defense_mode and active and attacker_wave_hp <= 0.0:
		resolve_defense_counter_charge(true)

func apply_wall_damage(section: String, dmg: float) -> bool:
	var breached_now: bool = false
	match section.to_lower():
		"left":
			var was_l: bool = wall_left_hp > 0.0
			wall_left_hp = maxf(0.0, wall_left_hp - dmg); breached_now = wall_left_hp <= 0.0
			if was_l and breached_now: _trigger_collapse("left", Vector3(-11.0, 3.2, -12.0), _stone_mat, _dust_left)
		"right":
			var was_r: bool = wall_right_hp > 0.0
			wall_right_hp = maxf(0.0, wall_right_hp - dmg); breached_now = wall_right_hp <= 0.0
			if was_r and breached_now: _trigger_collapse("right", Vector3(11.0, 3.2, -12.0), _stone_mat, _dust_right)
		"gate":
			var was_g: bool = gate_hp > 0.0
			gate_hp = maxf(0.0, gate_hp - dmg); breached_now = gate_hp <= 0.0
			if was_g and breached_now: _trigger_collapse("gate", Vector3(0.0, 2.6, -12.0), _oak_mat, _dust_gate)
	_sync_destructible_meshes()
	return breached_now

func _trigger_collapse(key: String, pos: Vector3, mat: Material, dust: GPUParticles3D) -> void:
	if _spawned_sections.has(key): return
	_spawned_sections[key] = true
	if dust != null and is_instance_valid(dust): dust.restart(); dust.emitting = true
	for entry: Dictionary in DestructibleFortification.spawn_fracture_chunks(self, pos, mat, 8):
		_fracture_chunks.append(entry)
	DestructibleFortification.trigger_phantom_punch(self, 0.78, "wall_collapse")

func _rebuild_navmesh_breach_links() -> void:
	active_breach_links.clear()
	if wall_left_hp <= 0.0: active_breach_links.append("left_breach")
	if wall_right_hp <= 0.0: active_breach_links.append("right_breach")
	if gate_hp <= 0.0: active_breach_links.append("gate_breach")
	if drawbridge_lowered: active_breach_links.append("tower_drawbridge")
	if _nav_region == null: return
	var nm := NavigationMesh.new()
	var verts := PackedVector3Array([Vector3(-24, 0, 24), Vector3(24, 0, 24), Vector3(24, 0, -10.5), Vector3(-24, 0, -10.5)])
	nm.add_polygon(PackedInt32Array([0, 1, 2, 3]))
	if not active_breach_links.is_empty():
		var base: int = verts.size()
		verts.append(Vector3(-18, 0, -10.5)); verts.append(Vector3(18, 0, -10.5))
		verts.append(Vector3(18, 0, -28)); verts.append(Vector3(-18, 0, -28))
		nm.add_polygon(PackedInt32Array([base, base + 1, base + 2, base + 3]))
	nm.set_vertices(verts); _nav_region.navigation_mesh = nm

func fire_trebuchet_stone(target_section: String = "left") -> Dictionary:
	var tgt := Vector3(-11.0, 3.0, -12.0) if target_section == "left" else (Vector3(11.0, 3.0, -12.0) if target_section == "right" else Vector3(0.0, 2.5, -12.0))
	var bnode := MeshInstance3D.new()
	bnode.mesh = _boulder_mesh; bnode.material_override = _stone_mat; bnode.position = Vector3(0.0, 7.0, 32.0)
	add_child(bnode)
	_trebuchet_arm_kick = 1.0
	var shot: Dictionary = {"section": target_section, "pos": Vector3(0.0, 7.0, 32.0), "vel": (tgt - Vector3(0.0, 7.0, 32.0)) * 0.45 + Vector3(0.0, 16.0, 0.0), "node": bnode, "defensive": false}
	trebuchet_shots.append(shot)
	return shot

func apply_keep_stand_damage(dmg: float) -> bool:
	if get_breach_count() <= 0: return false
	keep_stand_hp = maxf(0.0, keep_stand_hp - maxf(0.0, dmg))
	if keep_stand_hp <= 0.0 and not keep_captured:
		keep_captured = true; active = false
		var res: Dictionary = {"victory": true, "settlement_id": settlement_id, "breaches": get_breach_count(), "keep_captured": true}
		siege_completed.emit(true, settlement_id, get_breach_count())
		siege_result_ready.emit(res)
		return true
	return false

func step_siege_simulation(delta: float) -> void:
	if not active: return
	gatehouse_oil_cd = maxf(0.0, gatehouse_oil_cd - delta)
	onager_cd = maxf(0.0, onager_cd - delta)
	if _trebuchet_arm_kick > 0.0 and _trebuchet_node != null:
		_trebuchet_arm_kick = maxf(0.0, _trebuchet_arm_kick - delta * 2.8)
		_trebuchet_node.rotation_degrees.x = -sin(_trebuchet_arm_kick * PI) * 8.0
	ram_progress = minf(1.0, ram_progress + delta * 0.08)
	tower_progress = minf(1.0, tower_progress + delta * 0.06)
	if _ram_node != null: _ram_node.position.z = lerpf(18.0, -9.2, ram_progress)
	if _tower_node != null: _tower_node.position.z = lerpf(22.0, -9.6, tower_progress)
	if tower_progress >= 0.99 and not drawbridge_lowered:
		drawbridge_lowered = true
		if _drawbridge_pivot != null: _drawbridge_pivot.rotation_degrees.x = 0.0
		_rebuild_navmesh_breach_links()
	if ram_progress >= 0.99 and gate_hp > 0.0:
		apply_wall_damage("gate", 140.0 * delta)
	for i: int in range(trebuchet_shots.size() - 1, -1, -1):
		var sh: Dictionary = trebuchet_shots[i]
		var vel: Vector3 = (sh["vel"] as Vector3) + Vector3(0.0, -14.0 * delta, 0.0)
		var pos: Vector3 = (sh["pos"] as Vector3) + vel * delta
		sh["vel"] = vel; sh["pos"] = pos
		var bn: Node3D = sh.get("node") as Node3D
		if bn != null and is_instance_valid(bn): bn.position = pos
		var hit_done: bool = (pos.z >= 28.0 or pos.y <= 0.5) if bool(sh.get("defensive", false)) else (pos.z <= -11.5 or pos.y <= 0.5)
		if hit_done:
			if not bool(sh.get("defensive", false)): apply_wall_damage(str(sh["section"]), 320.0)
			if bn != null and is_instance_valid(bn): bn.queue_free()
			trebuchet_shots.remove_at(i)
		else:
			trebuchet_shots[i] = sh
	for c_idx: int in range(_fracture_chunks.size()):
		var ch: Dictionary = _fracture_chunks[c_idx]
		if bool(ch["sleeping"]): continue
		ch["age"] = float(ch["age"]) + delta
		if float(ch["age"]) >= DestructibleFortification.CHUNK_SLEEP_DELAY_SEC:
			var rb: RigidBody3D = ch["body"] as RigidBody3D
			if rb != null and is_instance_valid(rb): rb.freeze = true; rb.linear_velocity = Vector3.ZERO; rb.angular_velocity = Vector3.ZERO
			ch["sleeping"] = true
		_fracture_chunks[c_idx] = ch
	if _crowd != null: _crowd.step_crowd(delta)

func _sync_destructible_meshes() -> void:
	if _wall_left_node != null: _wall_left_node.visible = wall_left_hp > 0.0; _wall_left_node.collision_layer = 1 if wall_left_hp > 0.0 else 0
	if _rubble_left != null: _rubble_left.visible = wall_left_hp <= 0.0
	if _wall_right_node != null: _wall_right_node.visible = wall_right_hp > 0.0; _wall_right_node.collision_layer = 1 if wall_right_hp > 0.0 else 0
	if _rubble_right != null: _rubble_right.visible = wall_right_hp <= 0.0
	if _gate_node != null: _gate_node.visible = gate_hp > 0.0; _gate_node.collision_layer = 1 if gate_hp > 0.0 else 0
	_rebuild_navmesh_breach_links()

func _clear_fracture_chunks() -> void:
	for ch: Dictionary in _fracture_chunks:
		var rb: Node = ch.get("body") as Node
		if rb != null and is_instance_valid(rb): rb.queue_free()
	_fracture_chunks.clear()

func apply_boulder_shockwave(impact_pos: Vector3, radius: float = 6.5, force: float = 12.0) -> Dictionary:
	var bodies: Array[Node3D] = []
	for ch: Dictionary in _fracture_chunks:
		var rb: Node3D = ch.get("body") as Node3D
		if rb != null and is_instance_valid(rb): bodies.append(rb)
	DestructibleFortification.trigger_phantom_punch(self, 0.72, "boulder_shockwave")
	return DestructibleFortification.compute_boulder_shockwave(impact_pos, radius, force, bodies)

func get_fracture_chunk_count() -> int:
	return _fracture_chunks.size()
func get_sleeping_chunk_count() -> int:
	var n: int = 0
	for ch: Dictionary in _fracture_chunks:
		if bool(ch["sleeping"]): n += 1
	return n
func get_breach_count() -> int:
	return (1 if wall_left_hp <= 0.0 else 0) + (1 if wall_right_hp <= 0.0 else 0) + (1 if gate_hp <= 0.0 else 0)
func _physics_process(delta: float) -> void:
	if active: step_siege_simulation(delta)
