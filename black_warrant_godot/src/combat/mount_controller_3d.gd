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
const COUCH_MIN_SPEED: float = 10.2
const TRAMPLE_MIN_SPEED: float = 9.0
const GRAVITY: float = 18.0
const MORTUUS_GLB_PATH: String = "res://assets_3d/mounts/mortuus_destrier.glb"

var horse_name: String = "Mortuus"
var horse_hp: float = 220.0
var horse_max_hp: float = 220.0
var is_dead: bool = false
var current_gait: int = Gait.HALT
var current_speed: float = 0.0
var rider: EldarController = null
var couched_lance_active: bool = false
var saddle_seat: Node3D = null
var horse_visual: Node3D = null

var _yaw: float = 0.0
var _stride_phase: float = 0.0
var _last_w_tap_ms: int = -1000
var _last_s_tap_ms: int = -1000
var _couch_cd: float = 0.0
var _trample_cd: float = 0.0
var _visual_base_y: float = 0.0
var is_wading: bool = false
var _water_splash_fx: GPUParticles3D = null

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
	qm.albedo_color = Color(0.76, 0.84, 0.90, 0.65)
	qm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	qm.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	qm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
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
	match current_gait:
		Gait.REVERSE: return "BACK"
		Gait.HALT: return "HALT"
		Gait.WALK: return "WALK"
		Gait.TROT: return "TROT"
		Gait.CANTER: return "CANTER"
		Gait.GALLOP: return "GALLOP"
	return "HALT"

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
	rotation = Vector3(0.0, _yaw, 0.0)
	position = spawn_pos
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
	if not is_mounted() or current_speed < COUCH_MIN_SPEED:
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

	if is_mounted():
		var steer: float = Input.get_axis(&"move_right", &"move_left")
		if Input.is_key_pressed(KEY_W) and current_gait < Gait.GALLOP:
			if absf(current_speed - compute_gear_target_speed(current_gait)) < 0.8:
				current_gait = step_throttle_gear(current_gait, 1)
		elif Input.is_key_pressed(KEY_S) and current_gait > Gait.REVERSE and current_speed <= compute_gear_target_speed(current_gait) + 0.5:
			pass
		# Realistic turn inertia: agile at Walk/Trot, wide sweeping arc at Gallop!
		var turn_rate: float = lerpf(2.35, 0.95, clampf(absf(current_speed) / 13.8, 0.0, 1.0))
		_yaw += steer * turn_rate * delta
		rotation.y = _yaw
	else:
		current_gait = Gait.HALT

	var target_spd: float = compute_gear_target_speed(current_gait)
	is_wading = global_position.y <= SHALLOW_WATER_Y
	if is_wading:
		target_spd *= 0.65
	if _water_splash_fx != null:
		_water_splash_fx.emitting = is_wading and absf(current_speed) > 0.6
	var accel: float = 8.5 if target_spd > current_speed else 12.0
	current_speed = move_toward(current_speed, target_spd, accel * delta)

	# Auto-couch lance when Galloping with polearm equipped or deactivate if speed drops
	if current_speed < COUCH_MIN_SPEED - 1.5:
		couched_lance_active = false

	var fwd: Vector3 = -Basis(Vector3.UP, _yaw).z
	velocity.x = fwd.x * current_speed
	velocity.z = fwd.z * current_speed
	if not is_on_floor():
		velocity.y -= GRAVITY * delta
	move_and_slide()

	# Organic gallop bob, pitch & banking motion on visual charger
	if horse_visual != null:
		var spd_n: float = clampf(absf(current_speed) / 13.8, 0.0, 1.0)
		_stride_phase += delta * lerpf(1.5, 13.5, spd_n)
		horse_visual.position.y = _visual_base_y + absf(sin(_stride_phase)) * 0.12 * spd_n
		horse_visual.rotation.x = sin(_stride_phase) * 0.07 * spd_n
		var steer_bank: float = Input.get_axis(&"move_right", &"move_left") if is_mounted() else 0.0
		horse_visual.rotation.z = lerpf(horse_visual.rotation.z, steer_bank * 0.14 * spd_n, 1.0 - exp(-8.0 * delta))

	if is_mounted():
		_sync_rider_to_saddle()
		if current_speed >= TRAMPLE_MIN_SPEED and _trample_cd <= 0.0:
			_trample_cd = 0.28
			charge_trample_tick.emit(global_position + fwd * 1.15, current_speed)
		if couched_lance_active and _couch_cd <= 0.0:
			var tip_p: Vector3 = global_position + Vector3(0.0, 1.35, 0.0) + fwd * 2.55
			lance_impact_tick.emit(tip_p, compute_couched_lance_damage(34.0, current_speed))
			_couch_cd = 0.12
