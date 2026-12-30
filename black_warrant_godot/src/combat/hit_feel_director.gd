class_name HitFeelDirector
extends Node3D
## HitFeelDirector — Tactile Combat Hit-Stop, Directional Camera Trauma, Pooled Sparks/Splinters/Dust,
## Subtle Brushed-Steel Motion Smear Ribbon & Flat Grounded Weapon Death-Drop Settling.

signal impact_feedback(kind: String, world_pos: Vector3, intensity: float)

const HITSTOP_MIN_SEC: float = 0.035
const HITSTOP_MAX_SEC: float = 0.055
const TRAUMA_DECAY_PER_SEC: float = 2.65
const MAX_SHAKE_OFFSET_M: float = 0.14
const MAX_DROP_Y_M: float = 0.22
const MAX_DROP_UP_DOT: float = 0.35

var hitstop_remaining: float = 0.0
var camera_trauma: float = 0.0
var trauma_dir: Vector3 = Vector3.BACK
var smear_active: bool = false
var last_hitstop_sec: float = 0.0

var _spark_pool: Array[GPUParticles3D] = []
var _splinter_pool: Array[GPUParticles3D] = []
var _dust_pool: Array[GPUParticles3D] = []
var _spark_idx: int = 0
var _splinter_idx: int = 0
var _dust_idx: int = 0
var _smear_mesh: ImmediateMesh = null
var _smear_mi: MeshInstance3D = null
var _smear_points: Array[Array] = []
var _smear_life: float = 0.0
var _rng: RandomNumberGenerator = RandomNumberGenerator.new()

func _ready() -> void:
	_rng.seed = 20260402
	_init_particle_pools()
	_init_steel_smear_ribbon()

func _init_particle_pools() -> void:
	var spark_mat: ParticleProcessMaterial = _make_burst_pm(Vector3.UP, 78.0, 2.8, 6.2, -12.0, 0.04, 0.08)
	var spark_draw: QuadMesh = _make_quad_draw(Vector2(0.06, 0.14), Color(1.0, 0.84, 0.44, 0.92), true)
	for i: int in range(4):
		var sp: GPUParticles3D = _spawn_pooled_gpu("ParrySparks_%d" % i, 18, 0.28, spark_mat, spark_draw)
		_spark_pool.append(sp)

	var wood_mat: ParticleProcessMaterial = _make_burst_pm(Vector3.UP, 68.0, 1.8, 4.4, -14.0, 0.05, 0.11)
	var wood_draw: QuadMesh = _make_quad_draw(Vector2(0.09, 0.04), Color(0.56, 0.39, 0.22, 0.95), false)
	for j: int in range(3):
		var wd: GPUParticles3D = _spawn_pooled_gpu("WoodSplinters_%d" % j, 14, 0.42, wood_mat, wood_draw)
		_splinter_pool.append(wd)

	var dust_mat: ParticleProcessMaterial = _make_burst_pm(Vector3.UP, 82.0, 0.6, 1.6, -1.2, 0.22, 0.42)
	var dust_draw: QuadMesh = _make_quad_draw(Vector2(0.32, 0.32), Color(0.68, 0.62, 0.52, 0.34), false)
	for k: int in range(4):
		var du: GPUParticles3D = _spawn_pooled_gpu("FootDust_%d" % k, 10, 0.52, dust_mat, dust_draw)
		_dust_pool.append(du)

func _make_burst_pm(dir: Vector3, spread: float, vmin: float, vmax: float, grav_y: float, smin: float, smax: float) -> ParticleProcessMaterial:
	var pm := ParticleProcessMaterial.new()
	pm.direction = dir
	pm.spread = spread
	pm.initial_velocity_min = vmin
	pm.initial_velocity_max = vmax
	pm.gravity = Vector3(0.0, grav_y, 0.0)
	pm.scale_min = smin
	pm.scale_max = smax
	return pm

func _make_soft_radial_tex(inner_col: Color, outer_alpha: float = 0.0) -> GradientTexture2D:
	var grad := Gradient.new()
	grad.offsets = PackedFloat32Array([0.0, 0.45, 1.0])
	grad.colors = PackedColorArray([
		Color(inner_col.r, inner_col.g, inner_col.b, inner_col.a),
		Color(inner_col.r, inner_col.g, inner_col.b, inner_col.a * 0.48),
		Color(inner_col.r, inner_col.g, inner_col.b, outer_alpha)
	])
	var tex := GradientTexture2D.new()
	tex.gradient = grad
	tex.fill = GradientTexture2D.FILL_RADIAL
	tex.fill_from = Vector2(0.5, 0.5)
	tex.fill_to = Vector2(0.5, 0.0)
	tex.width = 32
	tex.height = 32
	return tex

func _make_quad_draw(sz: Vector2, col: Color, additive: bool) -> QuadMesh:
	var qm := QuadMesh.new()
	qm.size = sz
	var mat := StandardMaterial3D.new()
	mat.albedo_color = col
	mat.albedo_texture = _make_soft_radial_tex(Color(1.0, 1.0, 1.0, 1.0), 0.0)
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	if additive:
		mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	qm.material = mat
	return qm

func _spawn_pooled_gpu(node_name: String, amount: int, life: float, pm: ParticleProcessMaterial, draw_mesh: Mesh) -> GPUParticles3D:
	var gp := GPUParticles3D.new()
	gp.name = node_name
	gp.amount = amount
	gp.lifetime = life
	gp.one_shot = true
	gp.explosiveness = 0.92
	gp.emitting = false
	gp.process_material = pm
	gp.draw_pass_1 = draw_mesh
	gp.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(gp)
	return gp

func _init_steel_smear_ribbon() -> void:
	_smear_mesh = ImmediateMesh.new()
	_smear_mi = MeshInstance3D.new()
	_smear_mi.name = "BrushedSteelSmearRibbon"
	_smear_mi.mesh = _smear_mesh
	_smear_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.76, 0.78, 0.82, 0.28)
	mat.metallic = 0.78
	mat.roughness = 0.34
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_PER_VERTEX
	_smear_mi.material_override = mat
	add_child(_smear_mi)

static func compute_hitstop_duration(kinetic_impact: float) -> float:
	## Scales impact freeze cleanly between 35ms and 55ms by normalized kinetic force [0..1+].
	var norm: float = clampf(kinetic_impact, 0.0, 1.0)
	return lerpf(HITSTOP_MIN_SEC, HITSTOP_MAX_SEC, norm)

func trigger_hitstop(kinetic_impact: float) -> float:
	var dur: float = compute_hitstop_duration(kinetic_impact)
	hitstop_remaining = maxf(hitstop_remaining, dur)
	last_hitstop_sec = hitstop_remaining
	return hitstop_remaining

func consume_hitstop(delta: float) -> bool:
	if hitstop_remaining <= 0.0:
		return false
	hitstop_remaining = maxf(0.0, hitstop_remaining - maxf(0.0, delta))
	return true

func apply_trauma(amount: float, world_dir: Vector3 = Vector3.BACK) -> void:
	camera_trauma = clampf(camera_trauma + maxf(0.0, amount), 0.0, 1.0)
	if world_dir.length_squared() > 0.0001:
		trauma_dir = world_dir.normalized()

func get_trauma_shake_intensity() -> float:
	return camera_trauma * camera_trauma

func step_camera_trauma(delta: float) -> Vector3:
	if camera_trauma <= 0.0:
		return Vector3.ZERO
	var sq: float = camera_trauma * camera_trauma
	var jitter := Vector3(
		_rng.randf_range(-0.65, 0.65),
		_rng.randf_range(-0.55, 0.55),
		_rng.randf_range(-0.35, 0.35)
	)
	var offset: Vector3 = (trauma_dir * 0.60 + jitter * 0.40) * (sq * MAX_SHAKE_OFFSET_M)
	camera_trauma = maxf(0.0, camera_trauma - TRAUMA_DECAY_PER_SEC * maxf(0.0, delta))
	return offset

func spawn_parry_sparks(world_pos: Vector3, intensity: float = 0.85) -> void:
	if not _spark_pool.is_empty():
		var gp: GPUParticles3D = _spark_pool[_spark_idx % _spark_pool.size()]
		_spark_idx += 1
		if is_instance_valid(gp):
			gp.global_position = world_pos
			gp.restart()
			gp.emitting = true
	impact_feedback.emit("parry_spark", world_pos, clampf(intensity, 0.0, 1.0))

func spawn_shield_splinters(world_pos: Vector3, intensity: float = 0.70) -> void:
	if not _splinter_pool.is_empty():
		var gp: GPUParticles3D = _splinter_pool[_splinter_idx % _splinter_pool.size()]
		_splinter_idx += 1
		if is_instance_valid(gp):
			gp.global_position = world_pos
			gp.restart()
			gp.emitting = true
	impact_feedback.emit("shield_splinter", world_pos, clampf(intensity, 0.0, 1.0))

func spawn_footstep_dust(world_pos: Vector3, intensity: float = 0.50) -> void:
	if not _dust_pool.is_empty():
		var gp: GPUParticles3D = _dust_pool[_dust_idx % _dust_pool.size()]
		_dust_idx += 1
		if is_instance_valid(gp):
			gp.global_position = world_pos + Vector3(0.0, 0.04, 0.0)
			gp.restart()
			gp.emitting = true
	impact_feedback.emit("footstep_dust", world_pos, clampf(intensity, 0.0, 1.0))

func push_blade_smear_sample(base_pos: Vector3, tip_pos: Vector3) -> void:
	smear_active = true
	_smear_life = 0.14
	_smear_points.append([base_pos, tip_pos])
	if _smear_points.size() > 7:
		_smear_points.remove_at(0)
	_rebuild_smear_mesh()

func clear_smear() -> void:
	smear_active = false
	_smear_life = 0.0
	_smear_points.clear()
	if _smear_mesh != null:
		_smear_mesh.clear_surfaces()

func _rebuild_smear_mesh() -> void:
	if _smear_mesh == null:
		return
	_smear_mesh.clear_surfaces()
	if _smear_points.size() < 2:
		return
	_smear_mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
	var cnt: int = _smear_points.size()
	for i: int in range(cnt - 1):
		var a0: float = float(i) / float(cnt - 1)
		var a1: float = float(i + 1) / float(cnt - 1)
		var p0_b: Vector3 = _smear_points[i][0] as Vector3
		var p0_t: Vector3 = _smear_points[i][1] as Vector3
		var p1_b: Vector3 = _smear_points[i + 1][0] as Vector3
		var p1_t: Vector3 = _smear_points[i + 1][1] as Vector3
		var c0 := Color(0.78, 0.80, 0.84, 0.24 * a0)
		var c1 := Color(0.78, 0.80, 0.84, 0.24 * a1)
		_smear_mesh.surface_set_color(c0); _smear_mesh.surface_add_vertex(p0_b)
		_smear_mesh.surface_set_color(c0); _smear_mesh.surface_add_vertex(p0_t)
		_smear_mesh.surface_set_color(c1); _smear_mesh.surface_add_vertex(p1_t)
		_smear_mesh.surface_set_color(c0); _smear_mesh.surface_add_vertex(p0_b)
		_smear_mesh.surface_set_color(c1); _smear_mesh.surface_add_vertex(p1_t)
		_smear_mesh.surface_set_color(c1); _smear_mesh.surface_add_vertex(p1_b)
	_smear_mesh.surface_end()

func _process(delta: float) -> void:
	if smear_active:
		_smear_life -= delta
		if _smear_life <= 0.0:
			clear_smear()

static func settle_dropped_weapon_body(body: RigidBody3D, floor_y: float = 0.0) -> void:
	## Ensures detached sword/shield RigidBody3D rests flat within <= 0.22m height & abs(up_dot) <= 0.35.
	if body == null or not is_instance_valid(body):
		return
	var target_y: float = clampf(body.global_position.y, floor_y + 0.04, floor_y + 0.14)
	body.global_position.y = target_y
	var up_dot: float = absf(body.global_transform.basis.y.normalized().dot(Vector3.UP))
	if up_dot > MAX_DROP_UP_DOT:
		var flat_fwd: Vector3 = body.global_transform.basis.z
		flat_fwd.y = 0.0
		if flat_fwd.length_squared() < 0.001:
			flat_fwd = Vector3.FORWARD
		var flat_basis: Basis = TransformOracle.basis_from_forward_up(Vector3.UP, flat_fwd.normalized())
		body.global_transform = Transform3D(flat_basis, Vector3(body.global_position.x, target_y, body.global_position.z))
	body.linear_velocity = Vector3.ZERO
	body.angular_velocity = Vector3.ZERO

func reset_director() -> void:
	hitstop_remaining = 0.0
	camera_trauma = 0.0
	clear_smear()
	for gp: GPUParticles3D in _spark_pool:
		if is_instance_valid(gp):
			gp.emitting = false
	for gp2: GPUParticles3D in _splinter_pool:
		if is_instance_valid(gp2):
			gp2.emitting = false
	for gp3: GPUParticles3D in _dust_pool:
		if is_instance_valid(gp3):
			gp3.emitting = false
