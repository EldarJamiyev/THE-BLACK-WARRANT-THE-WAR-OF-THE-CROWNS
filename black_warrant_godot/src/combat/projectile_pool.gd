class_name ProjectilePool
extends Node3D
## ProjectilePool — Ring-Buffered Physical Arrow/Bolt Pool with Procedural ArrayMesh Shafts,
## Subtle Air-Streak Trails, Quadratic Drag Flight, and Sticking into Shields/Timber/Ground/Bodies.

const DEFAULT_POOL_SIZE: int = 48
const STUCK_LIFETIME_SEC: float = 8.0
const FLIGHT_MAX_LIFE_SEC: float = 4.5

var initial_pool_size: int = DEFAULT_POOL_SIZE
var _slots: Array[Dictionary] = []
var _cursor: int = 0
var _arrow_mesh: ArrayMesh = null
var _streak_mesh: ImmediateMesh = null
var _streak_mi: MeshInstance3D = null
var _shaft_mat: StandardMaterial3D = null
var _active_count: int = 0
var _total_fired: int = 0
var _total_reused: int = 0

func _ready() -> void:
	_build_shared_assets()
	_allocate_pool(initial_pool_size)

func _build_shared_assets() -> void:
	_shaft_mat = StandardMaterial3D.new()
	_shaft_mat.albedo_color = Color(0.32, 0.25, 0.18)
	_shaft_mat.metallic = 0.28
	_shaft_mat.roughness = 0.62

	# Procedural tapered arrow/bolt shaft + broadhead tip + tail fletching fins (zero banned primitive meshes)
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var sides: int = 6
	var r_shaft: float = 0.011
	var r_tip: float = 0.024
	var z_tail: float = 0.34
	var z_neck: float = -0.24
	var z_tip: float = -0.34
	for i: int in range(sides):
		var a0: float = float(i) * TAU / float(sides)
		var a1: float = float(i + 1) * TAU / float(sides)
		var p0t := Vector3(cos(a0) * r_shaft, sin(a0) * r_shaft, z_tail)
		var p1t := Vector3(cos(a1) * r_shaft, sin(a1) * r_shaft, z_tail)
		var p0n := Vector3(cos(a0) * r_shaft, sin(a0) * r_shaft, z_neck)
		var p1n := Vector3(cos(a1) * r_shaft, sin(a1) * r_shaft, z_neck)
		st.add_vertex(p0t); st.add_vertex(p1t); st.add_vertex(p1n)
		st.add_vertex(p0t); st.add_vertex(p1n); st.add_vertex(p0n)
		var b0 := Vector3(cos(a0) * r_tip, sin(a0) * r_tip, z_neck)
		var b1 := Vector3(cos(a1) * r_tip, sin(a1) * r_tip, z_neck)
		var apex := Vector3(0.0, 0.0, z_tip)
		st.add_vertex(b0); st.add_vertex(b1); st.add_vertex(apex)
	# Subtle fletching fins at tail
	for f_ang: float in [0.0, TAU / 3.0, TAU * 2.0 / 3.0]:
		var u := Vector3(cos(f_ang), sin(f_ang), 0.0)
		var f0 := u * 0.010 + Vector3(0.0, 0.0, 0.18)
		var f1 := u * 0.036 + Vector3(0.0, 0.0, 0.30)
		var f2 := u * 0.010 + Vector3(0.0, 0.0, 0.33)
		st.add_vertex(f0); st.add_vertex(f1); st.add_vertex(f2)
		st.add_vertex(f0); st.add_vertex(f2); st.add_vertex(f1)
	st.generate_normals()
	_arrow_mesh = st.commit()

	_streak_mesh = ImmediateMesh.new()
	_streak_mi = MeshInstance3D.new()
	_streak_mi.name = "ArrowAirStreakRibbon"
	_streak_mi.mesh = _streak_mesh
	_streak_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var smat := StandardMaterial3D.new()
	smat.albedo_color = Color(0.84, 0.82, 0.76, 0.24)
	smat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	smat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	smat.cull_mode = BaseMaterial3D.CULL_DISABLED
	_streak_mi.material_override = smat
	add_child(_streak_mi)

func _allocate_pool(count: int) -> void:
	for i: int in range(count):
		var mi := MeshInstance3D.new()
		mi.name = "PooledBolt_%d" % i
		mi.mesh = _arrow_mesh
		mi.material_override = _shaft_mat
		mi.visible = false
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(mi)
		_slots.append({
			"node": mi,
			"active": false,
			"stuck": false,
			"stuck_surface": "",
			"pos": Vector3.ZERO,
			"prev_pos": Vector3.ZERO,
			"vel": Vector3.ZERO,
			"damage": 44.0,
			"armor_piercing": 0.45,
			"friendly": true,
			"life": 0.0,
			"stuck_parent": null,
			"stuck_local_offset": Vector3.ZERO
		})

func ensure_initialized(count: int = DEFAULT_POOL_SIZE) -> void:
	if _arrow_mesh == null:
		_build_shared_assets()
	if _slots.is_empty():
		_allocate_pool(count)

func spawn_projectile(origin: Vector3, velocity: Vector3, damage: float, friendly: bool = true, armor_piercing: float = 0.45) -> int:
	ensure_initialized()
	var idx: int = _cursor % _slots.size()
	_cursor = (_cursor + 1) % _slots.size()
	var slot: Dictionary = _slots[idx]
	if bool(slot["active"]):
		_total_reused += 1
	else:
		_active_count += 1
	_total_fired += 1

	var mi: MeshInstance3D = slot["node"] as MeshInstance3D
	slot["active"] = true
	slot["stuck"] = false
	slot["stuck_surface"] = ""
	slot["pos"] = origin
	slot["prev_pos"] = origin
	slot["vel"] = velocity
	slot["damage"] = damage
	slot["armor_piercing"] = armor_piercing
	slot["friendly"] = friendly
	slot["life"] = FLIGHT_MAX_LIFE_SEC
	slot["stuck_parent"] = null
	slot["stuck_local_offset"] = Vector3.ZERO
	_slots[idx] = slot

	if mi != null and is_instance_valid(mi):
		mi.visible = true
		mi.global_position = origin
		if velocity.length_squared() > 0.001:
			mi.basis = TransformOracle.basis_from_forward_up(velocity.normalized(), Vector3.UP)
	return idx

func stick_projectile(idx: int, surface_kind: String, hit_pos: Vector3, anchor_node: Node3D = null) -> void:
	if idx < 0 or idx >= _slots.size():
		return
	var slot: Dictionary = _slots[idx]
	slot["stuck"] = true
	slot["stuck_surface"] = surface_kind # "shield", "timber", "ground", "body"
	slot["pos"] = hit_pos
	slot["vel"] = Vector3.ZERO
	slot["life"] = STUCK_LIFETIME_SEC
	if anchor_node != null and is_instance_valid(anchor_node):
		slot["stuck_parent"] = anchor_node
		slot["stuck_local_offset"] = hit_pos - anchor_node.global_position
	var mi: MeshInstance3D = slot["node"] as MeshInstance3D
	if mi != null and is_instance_valid(mi):
		mi.global_position = hit_pos
	_slots[idx] = slot

func release_slot(idx: int) -> void:
	if idx < 0 or idx >= _slots.size():
		return
	var slot: Dictionary = _slots[idx]
	if bool(slot["active"]):
		_active_count = maxi(0, _active_count - 1)
	slot["active"] = false
	slot["stuck"] = false
	slot["stuck_parent"] = null
	var mi: MeshInstance3D = slot["node"] as MeshInstance3D
	if mi != null and is_instance_valid(mi):
		mi.visible = false
	_slots[idx] = slot

func step_all(delta: float, hit_callback: Callable = Callable(), ground_sampler: Callable = Callable()) -> void:
	if _streak_mesh != null:
		_streak_mesh.clear_surfaces()
	var drew_any_streak: bool = false
	for i: int in range(_slots.size()):
		var slot: Dictionary = _slots[i]
		if not bool(slot["active"]):
			continue
		var life: float = float(slot["life"]) - delta
		if life <= 0.0:
			release_slot(i)
			continue
		slot["life"] = life
		var mi: MeshInstance3D = slot["node"] as MeshInstance3D

		if bool(slot["stuck"]):
			var anchor: Node3D = slot["stuck_parent"] as Node3D
			if anchor != null and is_instance_valid(anchor) and mi != null:
				mi.global_position = anchor.global_position + (slot["stuck_local_offset"] as Vector3)
			_slots[i] = slot
			continue

		var cur_p: Vector3 = slot["pos"] as Vector3
		var cur_v: Vector3 = slot["vel"] as Vector3
		var nxt: Dictionary = ArcheryBallistics.integrate_step(cur_p, cur_v, delta)
		var next_p: Vector3 = nxt["pos"] as Vector3
		var next_v: Vector3 = nxt["vel"] as Vector3
		slot["prev_pos"] = cur_p
		slot["pos"] = next_p
		slot["vel"] = next_v
		_slots[i] = slot

		if mi != null and is_instance_valid(mi):
			mi.global_position = next_p
			if next_v.length_squared() > 0.001:
				mi.basis = TransformOracle.basis_from_forward_up(next_v.normalized(), Vector3.UP)

		if _streak_mesh != null and cur_p.distance_squared_to(next_p) > 0.0004:
			if not drew_any_streak:
				_streak_mesh.surface_begin(Mesh.PRIMITIVE_LINES)
				drew_any_streak = true
			_streak_mesh.surface_add_vertex(cur_p)
			_streak_mesh.surface_add_vertex(next_p)

		if hit_callback.is_valid():
			var consumed: bool = bool(hit_callback.call(i, cur_p, next_p, next_v, float(slot["damage"]), bool(slot["friendly"]), float(slot["armor_piercing"])))
			if consumed:
				continue

		if ground_sampler.is_valid():
			var gy: float = float(ground_sampler.call(next_p.x, next_p.z))
			if next_p.y <= gy + 0.03:
				stick_projectile(i, "ground", Vector3(next_p.x, gy + 0.03, next_p.z))

	if drew_any_streak and _streak_mesh != null:
		_streak_mesh.surface_end()

func get_active_count() -> int:
	return _active_count

func get_pool_capacity() -> int:
	return _slots.size()

func get_stuck_count() -> int:
	var c: int = 0
	for s: Dictionary in _slots:
		if bool(s["active"]) and bool(s["stuck"]):
			c += 1
	return c

func get_total_fired() -> int:
	return _total_fired

func get_total_reused() -> int:
	return _total_reused

func clear_all() -> void:
	for i: int in range(_slots.size()):
		release_slot(i)
	if _streak_mesh != null:
		_streak_mesh.clear_surfaces()
