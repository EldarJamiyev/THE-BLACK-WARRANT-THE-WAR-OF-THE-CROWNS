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
	# Crisp directional metallic steel-clash sparks (zero oversized yellow dot confetti)
	var quad := QuadMesh.new()
	quad.size = Vector2(0.022, 0.14)
	var sgrad := Gradient.new()
	sgrad.offsets = PackedFloat32Array([0.0, 0.35, 0.80, 1.0])
	sgrad.colors = PackedColorArray([
		Color(1.0, 0.96, 0.82, 0.95),
		Color(1.0, 0.72, 0.28, 0.82),
		Color(0.82, 0.32, 0.06, 0.35),
		Color(0.30, 0.08, 0.02, 0.0)
	])
	var stex := GradientTexture2D.new()
	stex.gradient = sgrad
	stex.fill = GradientTexture2D.FILL_LINEAR
	stex.fill_from = Vector2(0.5, 0.0)
	stex.fill_to = Vector2(0.5, 1.0)
	stex.width = 8
	stex.height = 24

	var mat := StandardMaterial3D.new()
	mat.albedo_texture = stex
	mat.vertex_color_use_as_albedo = true
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	quad.material = mat

	var pmat := ParticleProcessMaterial.new()
	pmat.particle_flag_align_y = true
	pmat.direction = Vector3(0.0, 0.75, 0.0)
	pmat.spread = 78.0
	pmat.initial_velocity_min = 3.2
	pmat.initial_velocity_max = 7.4
	pmat.gravity = Vector3(0.0, -14.0, 0.0)
	pmat.scale_min = 0.55
	pmat.scale_max = 1.15
	var c_ramp := GradientTexture1D.new()
	c_ramp.gradient = sgrad
	pmat.color_ramp = c_ramp

	for i: int in range(SPARK_POOL_SIZE):
		var gp := GPUParticles3D.new()
		gp.name = "Spark_%d" % i
		gp.amount = 10
		gp.lifetime = 0.26
		gp.one_shot = true
		gp.explosiveness = 0.95
		gp.emitting = false
		gp.process_material = pmat
		gp.draw_pass_1 = quad
		add_child(gp)
		_sparks.append(gp)

func _init_bolt_pool() -> void:
	# Grounded dark-wood & forged-iron crossbow quarrels (ZERO neon-yellow emissive vertical laser beams!)
	var shaft := CylinderMesh.new()
	shaft.top_radius = 0.011
	shaft.bottom_radius = 0.014
	shaft.height = 0.46
	var fmat := StandardMaterial3D.new()
	fmat.albedo_color = Color(0.24, 0.18, 0.12)
	fmat.metallic = 0.35
	fmat.roughness = 0.62
	fmat.emission_enabled = false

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
			p.y += sin(t * PI) * 2.15
			var prev: Vector3 = mi.global_position
			mi.global_position = p
			if p.distance_squared_to(prev) > 0.0001:
				mi.look_at(p + (p - prev), Vector3.UP)
				mi.rotate_object_local(Vector3.RIGHT, PI * 0.5)
