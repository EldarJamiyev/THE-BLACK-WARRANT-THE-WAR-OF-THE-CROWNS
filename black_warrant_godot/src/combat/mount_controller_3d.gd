class_name MountController3D
extends CharacterBody3D
## MountController3D — Rideable Bannerlord Warhorse (Mortuus) for Battle3D.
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

func _ready() -> void:
	collision_layer = (1 << 1) # Layer 2: Player/Mount
	collision_mask = 1 # World/Terrain ONLY (passes freely through friendly infantry ranks!)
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
	saddle_seat.position = Vector3(0.0, 1.38, 0.08)
	add_child(saddle_seat)

	_build_destrier_visual()

func _build_destrier_visual() -> void:
	var root := Node3D.new()
	root.name = "MortuusVisual3D"
	add_child(root)
	horse_visual = root

	# Grounded dark charcoal destrier charger with barded neck, saddle & flowing tail (low draw call batched PBR!)
	var hide_mat := StandardMaterial3D.new()
	hide_mat.albedo_color = Color(0.09, 0.09, 0.105)
	hide_mat.roughness = 0.72
	hide_mat.metallic = 0.06
	var barding_mat := StandardMaterial3D.new()
	barding_mat.albedo_color = Color(0.16, 0.17, 0.21)
	barding_mat.metallic = 0.72
	barding_mat.roughness = 0.36
	var crimson_mat := StandardMaterial3D.new()
	crimson_mat.albedo_color = Color(0.42, 0.10, 0.11)
	crimson_mat.roughness = 0.86
	var brass_mat := StandardMaterial3D.new()
	brass_mat.albedo_color = Color(0.76, 0.60, 0.28)
	brass_mat.metallic = 0.82
	brass_mat.roughness = 0.32

	var body_st := SurfaceTool.new()
	body_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var barrel := CapsuleMesh.new()
	barrel.radius = 0.44
	barrel.height = 1.78
	body_st.append_from(barrel, 0, Transform3D(Basis(Vector3.RIGHT, PI * 0.5), Vector3(0.0, 1.18, 0.0)))
	var neck := CapsuleMesh.new()
	neck.radius = 0.23
	neck.height = 0.95
	body_st.append_from(neck, 0, Transform3D(Basis(Vector3.RIGHT, -0.58), Vector3(0.0, 1.56, -0.78)))
	var head := BoxMesh.new()
	head.size = Vector3(0.24, 0.26, 0.58)
	body_st.append_from(head, 0, Transform3D(Basis(Vector3.RIGHT, 0.38), Vector3(0.0, 1.88, -1.16)))
	# Four articulated legs
	for lx: float in [-0.26, 0.26]:
		for lz: float in [-0.62, 0.62]:
			var leg := CylinderMesh.new()
			leg.top_radius = 0.095
			leg.bottom_radius = 0.072
			leg.height = 1.05
			leg.radial_segments = 8
			body_st.append_from(leg, 0, Transform3D(Basis.IDENTITY, Vector3(lx, 0.52, lz)))
	var tail := CylinderMesh.new()
	tail.top_radius = 0.07
	tail.bottom_radius = 0.03
	tail.height = 0.88
	tail.radial_segments = 6
	body_st.append_from(tail, 0, Transform3D(Basis(Vector3.RIGHT, 0.35), Vector3(0.0, 0.96, 1.02)))
	var body_mi := MeshInstance3D.new()
	body_mi.mesh = body_st.commit()
	body_mi.material_override = hide_mat
	root.add_child(body_mi)

	# Crimson House Garamov Caparison & Armored Chanfron + Saddle
	var cap_mi := MeshInstance3D.new()
	var cap_b := BoxMesh.new()
	cap_b.size = Vector3(0.96, 0.62, 1.56)
	cap_mi.mesh = cap_b
	cap_mi.position = Vector3(0.0, 1.06, 0.04)
	cap_mi.material_override = crimson_mat
	root.add_child(cap_mi)

	var armor_st := SurfaceTool.new()
	armor_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var chanfron := BoxMesh.new()
	chanfron.size = Vector3(0.26, 0.10, 0.50)
	armor_st.append_from(chanfron, 0, Transform3D(Basis(Vector3.RIGHT, 0.38), Vector3(0.0, 1.98, -1.18)))
	var peytral := BoxMesh.new()
	peytral.size = Vector3(0.86, 0.44, 0.22)
	armor_st.append_from(peytral, 0, Transform3D(Basis.IDENTITY, Vector3(0.0, 1.18, -0.84)))
	var saddle := BoxMesh.new()
	saddle.size = Vector3(0.62, 0.20, 0.66)
	armor_st.append_from(saddle, 0, Transform3D(Basis.IDENTITY, Vector3(0.0, 1.56, 0.08)))
	var armor_mi := MeshInstance3D.new()
	armor_mi.mesh = armor_st.commit()
	armor_mi.material_override = barding_mat
	root.add_child(armor_mi)

	var trim_mi := MeshInstance3D.new()
	var trim_b := BoxMesh.new()
	trim_b.size = Vector3(0.98, 0.06, 1.58)
	trim_mi.mesh = trim_b
	trim_mi.position = Vector3(0.0, 0.77, 0.04)
	trim_mi.material_override = brass_mat
	root.add_child(trim_mi)

	_visual_base_y = 0.0

static func compute_gear_target_speed(gait: int) -> float:
	return float(GEAR_SPEEDS.get(clampi(gait, Gait.REVERSE, Gait.GALLOP), 0.0))

static func compute_couched_lance_damage(base_damage: float, speed_mps: float) -> float:
	## Bannerlord couched lance kinetic multiplier: devastating at Gallop (>= 10.2 m/s)!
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
	current_gait = Gait.WALK
	rider.set_mounted_on(self)
	AudioManager.play_sfx("war-horn")
	return true

func dismount_rider() -> bool:
	if not is_mounted():
		return false
	var old_rider: EldarController = rider
	rider = null
	couched_lance_active = false
	current_gait = Gait.HALT
	var side_off: Vector3 = Basis(Vector3.UP, _yaw).x * -1.35
	old_rider.set_mounted_on(null)
	old_rider.global_position = global_position + side_off + Vector3(0.0, 0.15, 0.0)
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

	# Organic gallop bob & pitch motion on visual charger
	if horse_visual != null:
		var spd_n: float = clampf(absf(current_speed) / 13.8, 0.0, 1.0)
		_stride_phase += delta * lerpf(1.5, 13.5, spd_n)
		horse_visual.position.y = _visual_base_y + absf(sin(_stride_phase)) * 0.14 * spd_n
		horse_visual.rotation.x = sin(_stride_phase) * 0.08 * spd_n

	if is_mounted():
		rider.global_position = saddle_seat.global_position
		if current_speed >= TRAMPLE_MIN_SPEED and _trample_cd <= 0.0:
			_trample_cd = 0.28
			charge_trample_tick.emit(global_position + fwd * 1.15, current_speed)
		if couched_lance_active and _couch_cd <= 0.0:
			var tip_p: Vector3 = global_position + Vector3(0.0, 1.35, 0.0) + fwd * 2.55
			lance_impact_tick.emit(tip_p, compute_couched_lance_damage(34.0, current_speed))
			_couch_cd = 0.12
