class_name VfxPool
extends Node3D
## VfxPool — Zero-allocation ring-buffer pool for GPUParticles3D sparks/impacts & parabolic crossbow bolts (Rules #18, #190, #196).

const SPARK_POOL_SIZE: int = 20
const BOLT_POOL_SIZE: int = 24

var _sparks: Array[GPUParticles3D] = []
var _spark_cursor: int = 0
var _bolts: Array[Dictionary] = []

func _ready() -> void:
	_init_spark_pool()
	_init_bolt_pool()

func _init_spark_pool() -> void:
	var quad := QuadMesh.new()
	quad.size = Vector2(0.14, 0.14)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(1.0, 0.78, 0.36, 0.95)
	mat.emission_enabled = true
	mat.emission = Color(1.0, 0.65, 0.22) * 2.2
	mat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	quad.material = mat

	var pmat := ParticleProcessMaterial.new()
	pmat.direction = Vector3(0.0, 1.0, 0.0)
	pmat.spread = 65.0
	pmat.initial_velocity_min = 2.5
	pmat.initial_velocity_max = 6.0
	pmat.gravity = Vector3(0.0, -9.8, 0.0)
	pmat.scale_min = 0.4
	pmat.scale_max = 1.0

	for i: int in range(SPARK_POOL_SIZE):
		var gp := GPUParticles3D.new()
		gp.name = "Spark_%d" % i
		gp.amount = 14
		gp.lifetime = 0.42
		gp.one_shot = true
		gp.explosiveness = 0.92
		gp.emitting = false
		gp.process_material = pmat
		gp.draw_pass_1 = quad
		add_child(gp)
		_sparks.append(gp)

func _init_bolt_pool() -> void:
	var shaft := CylinderMesh.new()
	shaft.top_radius = 0.025
	shaft.bottom_radius = 0.03
	shaft.height = 0.72
	var fmat := StandardMaterial3D.new()
	fmat.albedo_color = Color(0.98, 0.84, 0.46)
	fmat.emission_enabled = true
	fmat.emission = Color(0.95, 0.72, 0.30) * 1.1

	for i: int in range(BOLT_POOL_SIZE):
		var mi := MeshInstance3D.new()
		mi.name = "Bolt_%d" % i
		mi.mesh = shaft
		mi.material_override = fmat
		mi.visible = false
		add_child(mi)
		_bolts.append({
			"node": mi,
			"active": false,
			"start": Vector3.ZERO,
			"end": Vector3.ZERO,
			"t": 0.0,
			"on_hit": Callable()
		})

func spawn_spark(world_pos: Vector3) -> void:
	if _sparks.is_empty():
		return
	var gp: GPUParticles3D = _sparks[_spark_cursor]
	_spark_cursor = (_spark_cursor + 1) % _sparks.size()
	gp.global_position = world_pos
	gp.restart()
	gp.emitting = true

func spawn_bolt(from_pos: Vector3, to_pos: Vector3, on_hit: Callable) -> void:
	for b: Dictionary in _bolts:
		if not bool(b["active"]):
			b["active"] = true
			b["start"] = from_pos
			b["end"] = to_pos
			b["t"] = 0.0
			b["on_hit"] = on_hit
			var mi: MeshInstance3D = b["node"] as MeshInstance3D
			mi.global_position = from_pos
			mi.visible = true
			return

func reset_pool() -> void:
	for b: Dictionary in _bolts:
		b["active"] = false
		(b["node"] as MeshInstance3D).visible = false
	for gp: GPUParticles3D in _sparks:
		gp.emitting = false

func _physics_process(delta: float) -> void:
	for b: Dictionary in _bolts:
		if not bool(b["active"]):
			continue
		var t: float = float(b["t"]) + delta * 1.65
		b["t"] = t
		var mi: MeshInstance3D = b["node"] as MeshInstance3D
		if t >= 1.0:
			b["active"] = false
			mi.visible = false
			var cb: Callable = b["on_hit"]
			if cb.is_valid():
				cb.call()
		else:
			var s: Vector3 = b["start"]
			var e: Vector3 = b["end"]
			var p: Vector3 = s.lerp(e, t)
			p.y += sin(t * PI) * 5.2
			var prev: Vector3 = mi.global_position
			mi.global_position = p
			if p.distance_squared_to(prev) > 0.0001:
				mi.look_at(p + (p - prev), Vector3.UP)
				mi.rotate_object_local(Vector3.RIGHT, PI * 0.5)
