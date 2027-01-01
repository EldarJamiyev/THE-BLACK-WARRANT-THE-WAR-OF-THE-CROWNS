class_name MountController3D
extends CharacterBody3D
## MountController3D — Rideable tactical Warhorse (Mortuus) for Battle3D.
## Supports 5 throttle gears (Reverse/Halt/Walk/Trot/Canter/Gallop), turn radius inertia,
## Gallop trample knockdown, mounted 4-directional melee speed bonus, and [X] Couched Lance!

signal charge_trample_tick(origin: Vector3, speed: float)
signal lance_impact_tick(tip_pos: Vector3, damage: float)
signal horse_fell()

enum Gait { REVERSE = -1, HALT = 0, WALK = 1, TROT = 2, CANTER = 3, GALLOP = 4 }

const GEAR_SPEEDS: Dictionary = {
	Gait.REVERSE: -2.2,
	Gait.HALT: 0.0,
	Gait.WALK: 3.4,
	Gait.TROT: 6.4,
	Gait.CANTER: 9.8,
	Gait.GALLOP: 13.8
}
const COUCH_MIN_SPEED: float = 9.5
const TRAMPLE_MIN_SPEED: float = 7.5
const BRACED_PIKE_MIN_SPEED: float = 6.5
const LANCE_RECOVERY_SEC: float = 1.65
const REAR_DURATION_SEC: float = 0.65
const GRAVITY: float = 18.0
const MORTUUS_GLB_PATH: String = "res://assets_3d/mounts/mortuus_destrier.glb"

var horse_name: String = "Mortuus"
var horse_hp: float = 220.0
var horse_max_hp: float = 220.0
var is_dead: bool = false
var is_rearing: bool = false
var is_braking: bool = false
var mounted_upper_yaw_deg: float = 0.0
var current_gait: int = Gait.HALT
var current_speed: float = 0.0
var rider: EldarController = null
var couched_lance_active: bool = false
var lance_shatter_cd: float = 0.0
var saddle_seat: Node3D = null
var horse_visual: Node3D = null
var water_physics: WaterFordPhysics = null
var track_pool: Node3D = null
var _hoof_stamp_cd: float = 0.0

var _yaw: float = 0.0
var _stride_phase: float = 0.0
var _last_w_tap_ms: int = -1000
var _last_s_tap_ms: int = -1000
var _couch_cd: float = 0.0
var _trample_cd: float = 0.0
var _rear_timer: float = 0.0
var _last_safe_pos: Vector3 = Vector3.ZERO
var _visual_base_y: float = 0.0
var is_wading: bool = false
var _water_splash_fx: GPUParticles3D = null
var _brake_dust_fx: GPUParticles3D = null

const RIDER_PELVIS_OFFSET_Y: float = 0.88
const SHALLOW_WATER_Y: float = -0.35
const DEEP_WATER_Y: float = -0.70

func _ready() -> void:
	# Layer 1 while unmounted so Eldar on foot CANNOT clip into Mortuus's torso/belly; switches to Layer 2 while mounted!
	collision_layer = 1
	collision_mask = 1
	floor_snap_length = 0.55
	floor_max_angle = deg_to_rad(52.0)

	var col := CollisionShape3D.new()
	var cap := CapsuleShape3D.new()
	cap.radius = 0.55
	cap.height = 1.95
	col.shape = cap
	col.position = Vector3(0.0, 0.98, 0.0)
	add_child(col)

	saddle_seat = Node3D.new()
	saddle_seat.name = "SaddleSeat3D"
	saddle_seat.position = Vector3(0.0, 1.42, 0.04)
	add_child(saddle_seat)

	_build_destrier_visual()
	_build_water_splash_fx()
	_build_brake_dust_fx()
	if water_physics == null:
		water_physics = WaterFordPhysics.new()

func _make_soft_puff_texture() -> GradientTexture2D:
	var grad := Gradient.new()
	grad.offsets = PackedFloat32Array([0.0, 0.42, 1.0])
	grad.colors = PackedColorArray([
		Color(1.0, 1.0, 1.0, 0.90),
		Color(1.0, 1.0, 1.0, 0.36),
		Color(1.0, 1.0, 1.0, 0.0)
	])
	var tex := GradientTexture2D.new()
	tex.gradient = grad
	tex.fill = GradientTexture2D.FILL_RADIAL
	tex.fill_from = Vector2(0.5, 0.5)
	tex.fill_to = Vector2(0.5, 0.0)
	tex.width = 32
	tex.height = 32
	return tex

func _build_brake_dust_fx() -> void:
	_brake_dust_fx = GPUParticles3D.new()
	_brake_dust_fx.name = "MortuusBrakeDustFX"
	_brake_dust_fx.amount = 18
	_brake_dust_fx.lifetime = 0.45
	_brake_dust_fx.emitting = false
	var pm := ParticleProcessMaterial.new()
	pm.direction = Vector3(0.0, 0.65, 0.75)
	pm.spread = 42.0
	pm.initial_velocity_min = 0.8
	pm.initial_velocity_max = 2.4
	pm.gravity = Vector3(0.0, -3.5, 0.0)
	pm.scale_min = 0.16
	pm.scale_max = 0.34
	_brake_dust_fx.process_material = pm
	var q := QuadMesh.new()
	q.size = Vector2(0.28, 0.28)
	var qm := StandardMaterial3D.new()
	qm.albedo_color = Color(0.68, 0.60, 0.48, 0.36)
	qm.albedo_texture = _make_soft_puff_texture()
	qm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	qm.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	qm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	qm.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	q.material = qm
	_brake_dust_fx.draw_pass_1 = q
	_brake_dust_fx.position = Vector3(0.0, 0.14, 0.42)
	add_child(_brake_dust_fx)

func _build_water_splash_fx() -> void:
	_water_splash_fx = GPUParticles3D.new()
	_water_splash_fx.name = "MortuusWaterSplashFX"
	_water_splash_fx.amount = 24
	_water_splash_fx.lifetime = 0.55
	_water_splash_fx.emitting = false
	var pm := ParticleProcessMaterial.new()
	pm.direction = Vector3(0.0, 1.0, 0.35)
	pm.spread = 48.0
	pm.initial_velocity_min = 1.2
	pm.initial_velocity_max = 3.0
	pm.gravity = Vector3(0.0, -9.8, 0.0)
	pm.scale_min = 0.12
	pm.scale_max = 0.28
	_water_splash_fx.process_material = pm
	var q := QuadMesh.new()
	q.size = Vector2(0.22, 0.22)
	var qm := StandardMaterial3D.new()
	qm.albedo_color = Color(0.76, 0.84, 0.90, 0.52)
	qm.albedo_texture = _make_soft_puff_texture()
	qm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	qm.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	qm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	qm.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	q.material = qm
	_water_splash_fx.draw_pass_1 = q
	_water_splash_fx.position = Vector3(0.0, 0.22, 0.0)
	add_child(_water_splash_fx)

func _set_rider_cloak_mounted_clamp(val: float) -> void:
	if rider == null or not is_instance_valid(rider) or rider.rig == null:
		return
	var stack: Array[Node] = [rider.rig]
	while not stack.is_empty():
		var n: Node = stack.pop_back() as Node
		if n is MeshInstance3D:
			var mi: MeshInstance3D = n as MeshInstance3D
			if mi.material_override is ShaderMaterial:
				var sm: ShaderMaterial = mi.material_override as ShaderMaterial
				if sm.shader != null and sm.shader.resource_path.contains("cape_cloth"):
					sm.set_shader_parameter("mounted_clamp", val)
		for c: Node in n.get_children():
			stack.append(c)

func _build_destrier_visual() -> void:
	var root := Node3D.new()
	root.name = "MortuusVisual3D"
	add_child(root)
	horse_visual = root

	var inst: Node3D = WeaponSocketRig.load_glb_instance(MORTUUS_GLB_PATH)
	if inst == null:
		push_error("MountController3D: failed to load artist-sculpted warhorse GLB at %s" % MORTUUS_GLB_PATH)
		_visual_base_y = 0.0
		return
	inst.name = "MortuusDestrierGLB"
	inst.position = Vector3.ZERO
	inst.scale = Vector3.ONE
	root.add_child(inst)
	_enable_shadows_recursive(inst)
	_visual_base_y = 0.0

func _enable_shadows_recursive(node: Node) -> void:
	if node is GeometryInstance3D:
		(node as GeometryInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	for child: Node in node.get_children():
		_enable_shadows_recursive(child)

static func compute_gear_target_speed(gait: int) -> float:
	return float(GEAR_SPEEDS.get(clampi(gait, Gait.REVERSE, Gait.GALLOP), 0.0))

static func compute_couched_lance_damage(base_damage: float, speed_mps: float) -> float:
	## tactical couched lance kinetic multiplier: devastating at Gallop (>= 10.2 m/s)!
	var spd_mult: float = 1.0 + maxf(0.0, speed_mps) * 0.145
	return base_damage * spd_mult

static func step_throttle_gear(cur_gait: int, delta_gear: int) -> int:
	return clampi(cur_gait + delta_gear, Gait.REVERSE, Gait.GALLOP)

func get_gait_label() -> String:
	if is_rearing:
		return "REAR"
	match current_gait:
		Gait.REVERSE: return "BACK"
		Gait.HALT: return "HALT"
		Gait.WALK: return "WALK"
		Gait.TROT: return "TROT"
		Gait.CANTER: return "CANTER"
		Gait.GALLOP: return "GALLOP"
	return "HALT"

func trigger_obstacle_rear() -> void:
	is_rearing = true
	_rear_timer = REAR_DURATION_SEC
	current_gait = Gait.HALT
	current_speed = 0.0
	couched_lance_active = false

func notify_lance_hit_shatter() -> void:
	couched_lance_active = false
	lance_shatter_cd = LANCE_RECOVERY_SEC

func set_mounted_aim_yaw(desired_yaw_deg: float) -> float:
	mounted_upper_yaw_deg = ArcheryBallistics.clamp_mounted_upper_body_yaw(desired_yaw_deg, rad_to_deg(_yaw))
	return mounted_upper_yaw_deg

func get_mount_velocity_vector() -> Vector3:
	return -Basis(Vector3.UP, _yaw).z * current_speed

static func evaluate_braced_pike_impact(mount_speed: float, heading_dot: float, defender_braced: bool) -> Dictionary:
	## Head-on charge into braced shieldwall/halberd infantry stops mount, rears horse & shocks rider.
	if not defender_braced or mount_speed < BRACED_PIKE_MIN_SPEED or heading_dot < 0.45:
		return {"countered": false, "rear_mount": false, "stop_momentum": false, "rider_unhorse_shock": 0.0, "horse_damage": 0.0}
	return {
		"countered": true,
		"rear_mount": true,
		"stop_momentum": true,
		"rider_unhorse_shock": clampf(mount_speed * 3.8, 22.0, 58.0),
		"horse_damage": clampf(mount_speed * 4.5, 25.0, 72.0)
	}

func apply_braced_pike_counter(heading_dot: float, defender_braced: bool) -> Dictionary:
	var res: Dictionary = evaluate_braced_pike_impact(current_speed, heading_dot, defender_braced)
	if bool(res["countered"]):
		trigger_obstacle_rear()
		apply_horse_damage(float(res["horse_damage"]))
	return res

func is_mounted() -> bool:
	return rider != null and is_instance_valid(rider)

func reset_mount(spawn_pos: Vector3, yaw_rad: float = 0.0) -> void:
	if is_mounted():
		dismount_rider()
	horse_hp = horse_max_hp
	is_dead = false
	current_gait = Gait.HALT
	current_speed = 0.0
	couched_lance_active = false
	_yaw = yaw_rad
	basis = TransformOracle.basis_from_forward_up(-Basis(Vector3.UP, _yaw).z, Vector3.UP)
	position = spawn_pos
	_last_safe_pos = spawn_pos
	is_rearing = false
	is_braking = false
	_rear_timer = 0.0
	lance_shatter_cd = 0.0
	velocity = Vector3.ZERO
	if horse_visual != null:
		horse_visual.rotation = Vector3.ZERO
		horse_visual.position = Vector3.ZERO
	visible = true

func mount_rider(eldar_ctrl: EldarController) -> bool:
	if is_dead or eldar_ctrl == null or is_mounted():
		return false
	rider = eldar_ctrl
	collision_layer = (1 << 1) # Switch off Layer 1 while mounted so rider SpringArm never collides with own horse
	current_gait = Gait.WALK
	rider.set_mounted_on(self)
	_set_rider_cloak_mounted_clamp(1.0)
	_sync_rider_to_saddle()
	AudioManager.play_sfx("war-horn")
	return true

func _sync_rider_to_saddle() -> void:
	if not is_mounted() or saddle_seat == null:
		return
	# Seat rider pelvis cleanly onto Mortuus saddle_seat (y ~= 1.42m -> rider root y ~= horse_y + 0.54m, boots above ground!)
	rider.global_position = saddle_seat.global_position - Vector3(0.0, RIDER_PELVIS_OFFSET_Y, 0.0)

func dismount_rider() -> bool:
	if not is_mounted():
		return false
	_set_rider_cloak_mounted_clamp(0.0)
	var old_rider: EldarController = rider
	rider = null
	collision_layer = 1 # Solid obstacle again while unmounted so rider never walks inside horse belly
	couched_lance_active = false
	current_gait = Gait.HALT
	var right_v: Vector3 = Basis(Vector3.UP, _yaw).x
	var fwd_v: Vector3 = -Basis(Vector3.UP, _yaw).z
	var candidates: Array[Vector3] = [
		global_position - right_v * 1.45,
		global_position + right_v * 1.45,
		global_position - fwd_v * 1.75
	]
	var chosen_pos: Vector3 = candidates[0] + Vector3(0.0, 0.08, 0.0)
	if is_inside_tree():
		var space: PhysicsDirectSpaceState3D = get_world_3d().direct_space_state
		for cand: Vector3 in candidates:
			var wall_q := PhysicsRayQueryParameters3D.create(global_position + Vector3(0.0, 1.0, 0.0), cand + Vector3(0.0, 1.0, 0.0), 1, [get_rid(), old_rider.get_rid()])
			if not space.intersect_ray(wall_q).is_empty():
				continue
			var fl_q := PhysicsRayQueryParameters3D.create(cand + Vector3(0.0, 2.5, 0.0), cand + Vector3(0.0, -3.5, 0.0), 1, [get_rid(), old_rider.get_rid()])
			var fl_h: Dictionary = space.intersect_ray(fl_q)
			if not fl_h.is_empty():
				var hp: Vector3 = fl_h.get("position", cand) as Vector3
				chosen_pos = Vector3(hp.x, hp.y + 0.05, hp.z)
				break
	old_rider.set_mounted_on(null)
	old_rider.global_position = chosen_pos
	return true

func toggle_couched_lance() -> bool:
	if not is_mounted() or current_speed <= COUCH_MIN_SPEED or lance_shatter_cd > 0.0:
		couched_lance_active = false
		return false
	couched_lance_active = not couched_lance_active
	return couched_lance_active

func apply_horse_damage(amount: float) -> void:
	if is_dead:
		return
	horse_hp = maxf(0.0, horse_hp - maxf(1.0, amount))
	if horse_hp <= 0.0:
		is_dead = true
		couched_lance_active = false
		current_gait = Gait.HALT
		current_speed = 0.0
		if is_mounted():
			dismount_rider()
		if horse_visual != null:
			horse_visual.rotation_degrees.z = 82.0
			horse_visual.position.y = -0.35
		horse_fell.emit()

func handle_mount_input(event: InputEvent) -> void:
	if not is_mounted() or is_dead:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		var kc: int = (event as InputEventKey).keycode
		var now_ms: int = Time.get_ticks_msec()
		if kc == KEY_W:
			if now_ms - _last_w_tap_ms < 320:
				current_gait = step_throttle_gear(current_gait, 1)
			elif current_gait <= Gait.HALT:
				current_gait = Gait.WALK
			_last_w_tap_ms = now_ms
		elif kc == KEY_S:
			if now_ms - _last_s_tap_ms < 320:
				current_gait = Gait.HALT if current_gait > Gait.HALT else Gait.REVERSE
			else:
				current_gait = step_throttle_gear(current_gait, -1)
			_last_s_tap_ms = now_ms
		elif kc == KEY_X:
			toggle_couched_lance()

func _physics_process(delta: float) -> void:
	if not visible or is_dead:
		return
	_couch_cd = maxf(0.0, _couch_cd - delta)
	_trample_cd = maxf(0.0, _trample_cd - delta)
	lance_shatter_cd = maxf(0.0, lance_shatter_cd - delta)
	if is_rearing:
		_rear_timer = maxf(0.0, _rear_timer - delta)
		if _rear_timer <= 0.0:
			is_rearing = false

	if is_mounted() and not is_rearing:
		var steer: float = Input.get_axis(&"move_right", &"move_left")
		if Input.is_key_pressed(KEY_W) and current_gait < Gait.GALLOP:
			if absf(current_speed - compute_gear_target_speed(current_gait)) < 0.8:
				current_gait = step_throttle_gear(current_gait, 1)
		elif Input.is_key_pressed(KEY_S) and current_gait > Gait.REVERSE and current_speed <= compute_gear_target_speed(current_gait) + 0.5:
			pass
		# Realistic turn inertia: agile at Walk/Trot, wide sweeping arc at Gallop!
		var turn_rate: float = lerpf(2.35, 0.95, clampf(absf(current_speed) / 13.8, 0.0, 1.0))
		_yaw += steer * turn_rate * delta
		basis = TransformOracle.slerp_basis(basis, TransformOracle.basis_from_forward_up(-Basis(Vector3.UP, _yaw).z, Vector3.UP), 1.0 - exp(-18.0 * delta))
	elif not is_mounted():
		current_gait = Gait.HALT

	var target_spd: float = compute_gear_target_speed(current_gait)
	var drag_mult: float = water_physics.get_drag_multiplier(global_position) if water_physics != null else 1.0
	is_wading = water_physics.is_shallow_ford(global_position) if water_physics != null else (global_position.y <= SHALLOW_WATER_Y)
	if is_wading:
		target_spd *= WaterFordPhysics.SHALLOW_FORD_DRAG_MULT
	elif drag_mult <= 0.0:
		target_spd = 0.0
	if _water_splash_fx != null:
		_water_splash_fx.emitting = is_wading and absf(current_speed) > 0.6

	is_braking = (current_speed > 6.0 and target_spd < current_speed - 2.0)
	if _brake_dust_fx != null:
		_brake_dust_fx.emitting = is_braking and not is_wading

	var accel: float = 8.5 if target_spd > current_speed else 12.0
	var prev_spd: float = current_speed
	current_speed = move_toward(current_speed, target_spd, accel * delta)

	# Auto-couch lance when Galloping (> 9.5 m/s) or drop if speed falls below threshold
	if current_speed > COUCH_MIN_SPEED and is_mounted() and lance_shatter_cd <= 0.0 and not is_rearing and prev_spd <= COUCH_MIN_SPEED:
		couched_lance_active = true
	elif current_speed <= COUCH_MIN_SPEED - 0.8 or lance_shatter_cd > 0.0:
		couched_lance_active = false

	var fwd: Vector3 = -Basis(Vector3.UP, _yaw).z
	velocity.x = fwd.x * current_speed
	velocity.z = fwd.z * current_speed
	if not is_on_floor():
		velocity.y -= GRAVITY * delta
	move_and_slide()

	# Hard deep-water barrier (> 0.70m depth): neither player nor AI can ride underwater!
	if water_physics != null:
		var wc: Dictionary = water_physics.clamp_actor_position(global_position, _last_safe_pos)
		if bool(wc["blocked"]):
			global_position = wc["pos"] as Vector3
			current_speed = minf(current_speed, 0.0)
			current_gait = Gait.HALT
			velocity = Vector3.ZERO
		else:
			_last_safe_pos = global_position
	elif global_position.y < DEEP_WATER_Y:
		global_position.y = DEEP_WATER_Y
		current_speed = 0.0
		velocity = Vector3.ZERO

	# Obstacle Rear when colliding head-on with solid wall/parapet at high speed
	if is_mounted() and prev_spd > 8.5 and is_on_wall() and not is_rearing:
		trigger_obstacle_rear()

	# Organic gallop bob, rearing pitch & TransformOracle turn-radius banking
	if horse_visual != null:
		var spd_n: float = clampf(absf(current_speed) / 13.8, 0.0, 1.0)
		_stride_phase += delta * lerpf(1.5, 13.5, spd_n)
		horse_visual.position.y = _visual_base_y + absf(sin(_stride_phase)) * 0.12 * spd_n
		var target_pitch: float = 0.56 if is_rearing else (sin(_stride_phase) * 0.07 * spd_n - (0.12 if is_braking else 0.0))
		horse_visual.rotation.x = lerpf(horse_visual.rotation.x, target_pitch, 1.0 - exp(-10.0 * delta))
		var steer_bank: float = Input.get_axis(&"move_right", &"move_left") if is_mounted() else 0.0
		horse_visual.rotation.z = lerpf(horse_visual.rotation.z, steer_bank * 0.16 * spd_n, 1.0 - exp(-8.0 * delta))

	if is_mounted():
		_sync_rider_to_saddle()
		_hoof_stamp_cd = maxf(0.0, _hoof_stamp_cd - delta)
		if absf(current_speed) > 1.8 and _hoof_stamp_cd <= 0.0 and track_pool != null and track_pool.has_method("stamp_hoof"):
			_hoof_stamp_cd = lerpf(0.42, 0.16, clampf(absf(current_speed) / 13.8, 0.0, 1.0))
			var sk: String = "mud" if is_wading else "snow"
			track_pool.call("stamp_hoof", global_position, fwd, sk)
		if current_speed >= TRAMPLE_MIN_SPEED and _trample_cd <= 0.0:
			_trample_cd = 0.28
			charge_trample_tick.emit(global_position + fwd * 1.15, current_speed)
		if couched_lance_active and _couch_cd <= 0.0:
			var tip_p: Vector3 = global_position + Vector3(0.0, 1.35, 0.0) + fwd * 2.55
			lance_impact_tick.emit(tip_p, compute_couched_lance_damage(34.0, current_speed))
			_couch_cd = 0.12
