class_name EldarController
extends CharacterBody3D
## EldarController — Grounded 3rd-Person CharacterBody3D Controller for Blackthorne Keep (Rules #126-#150).
## Accel/friction curves, 0.12s coyote, 0.15s jump buffer, smooth crouch + ShapeCast3D stand check, SpringArm3D, [E] interact.

const MOVE_SPEED: float = 4.8
const SPRINT_SPEED: float = 7.4
const CROUCH_SPEED: float = 2.6
const GROUND_ACCEL: float = 30.0
const GROUND_FRICTION: float = 12.0
const AIR_ACCEL_MULT: float = 0.22
const JUMP_VEL: float = 5.4
const GRAVITY: float = 15.0
const COYOTE_MAX: float = 0.12
const JUMP_BUFFER_MAX: float = 0.15
const BASE_FOV: float = 50.0

var rig: WeaponSocketRig
var yaw_pivot: Node3D
var pitch_pivot: Node3D
var spring_arm: SpringArm3D
var camera: Camera3D
var col_shape: CollisionShape3D
var stand_check: ShapeCast3D
var inventory: InventoryResource

var active_control: bool = false
var is_crouching: bool = false
var first_person_mode: bool = false
var _coyote_timer: float = 0.0
var _jump_buffer: float = 0.0
var _was_on_floor: bool = true
var _cam_dip: float = 0.0
var _yaw: float = 0.0
var _pitch: float = -0.22
var _current_interactable: Node = null
var _armory_preview_timer: float = 0.0

func _ready() -> void:
	collision_layer = (1 << 1) # Layer 2: Player
	collision_mask = 1 | (1 << 2) # Layer 1: World + Layer 3: Ally/CourtNPC (keeps SpringArm3D on Layer 1 only!)
	floor_snap_length = 0.3
	floor_max_angle = deg_to_rad(46.0)

	col_shape = CollisionShape3D.new()
	var cap := CapsuleShape3D.new()
	cap.radius = 0.36
	cap.height = 1.85
	col_shape.shape = cap
	col_shape.position = Vector3(0.0, 0.925, 0.0)
	add_child(col_shape)

	# Overhead stand clearance check (Rule #132)
	stand_check = ShapeCast3D.new()
	var sc_shape := SphereShape3D.new()
	sc_shape.radius = 0.32
	stand_check.shape = sc_shape
	stand_check.position = Vector3(0.0, 1.35, 0.0)
	stand_check.target_position = Vector3(0.0, 0.65, 0.0)
	stand_check.collision_mask = 1
	add_child(stand_check)

	# Real rigged Eldar Garamov in dignified sheathed Keep stance (zero horizontal tray shield or drawn sword in his own hall!)
	rig = WeaponSocketRig.new()
	rig.name = "EldarKeepRig"
	add_child(rig)
	rig.setup_character("res://assets/models/characters/char_eldar_garamov.glb")
	rig.apply_armor_palette(Color(0.16, 0.175, 0.21), 0.82, 0.30, Color(0.80, 0.64, 0.30))
	rig.apply_character_regalia(&"eldar")
	rig.set_stance_mode(&"keep_relaxed")

	inventory = InventoryResource.new()
	inventory.populate_eldar_armory()
	equip_weapon_id(CampaignState.equipped_right_weapon)
	equip_weapon_id(CampaignState.equipped_left_weapon)
	rig.set_keep_sheathed(true)

	# Nested YawPivot -> PitchPivot -> SpringArm3D (with SphereShape3D sweep so pillars NEVER clip camera!)
	yaw_pivot = Node3D.new()
	yaw_pivot.name = "YawPivot"
	yaw_pivot.position = Vector3(0.0, 1.62, 0.0)
	add_child(yaw_pivot)

	pitch_pivot = Node3D.new()
	pitch_pivot.name = "PitchPivot"
	yaw_pivot.add_child(pitch_pivot)

	spring_arm = SpringArm3D.new()
	var cam_sphere := SphereShape3D.new()
	cam_sphere.radius = 0.28
	spring_arm.shape = cam_sphere
	spring_arm.spring_length = 4.2
	spring_arm.margin = 0.30
	spring_arm.collision_mask = 1
	spring_arm.add_excluded_object(get_rid())
	pitch_pivot.add_child(spring_arm)

	camera = Camera3D.new()
	camera.fov = BASE_FOV
	camera.far = 260.0
	spring_arm.add_child(camera)

	# Build real AnimationTree BlendSpace1D (Idle-loop <-> Walk-loop <-> Run-loop) on Eldar's rig
	rig.setup_locomotion_blend_tree()

var _mouse_captured_in_keep: bool = false

func set_keep_mouse_captured(captured: bool) -> void:
	if GameSettings._is_automated_cli():
		_mouse_captured_in_keep = false
		return
	_mouse_captured_in_keep = captured
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED if captured else Input.MOUSE_MODE_VISIBLE

func equip_weapon_id(wid: String) -> void:
	if wid.is_empty() or rig == null:
		return
	var wd: WeaponData = WeaponData.make_preset(wid)
	rig.equip_weapon(wd)
	if wd.socket_bone == &"weapon_socket_l":
		CampaignState.equipped_left_weapon = wid
	else:
		CampaignState.equipped_right_weapon = wid
	if rig.is_keep_sheathed:
		rig.set_keep_sheathed(true)

func cycle_armory_weapon() -> String:
	if inventory == null or inventory.slots.is_empty():
		return ""
	var right_ids: Array[String] = ["wpn_garamov_longsword", "wpn_black_banner_halberd", "wpn_heavy_crossbow"]
	var cur_idx: int = right_ids.find(CampaignState.equipped_right_weapon)
	var next_id: String = right_ids[(cur_idx + 1) % right_ids.size()]
	equip_weapon_id(next_id)
	# Briefly draw ONLY the newly equipped right-hand weapon indoors for 3.5s (never pop out a sideways shield in Keep3D!)
	if rig != null:
		rig.set_keep_sheathed(true)
		if rig.right_weapon_mount != null:
			rig.right_weapon_mount.visible = true
		rig.play_anim(WeaponSocketRig.ANIM_ATTACK, true)
		_armory_preview_timer = 3.5
	AudioManager.play_sfx("sword-draw")
	return WeaponData.make_preset(next_id).display_name

func get_focused_interactable_id() -> String:
	if _current_interactable == null or not is_instance_valid(_current_interactable):
		return ""
	if _current_interactable is CourtNPC:
		return (_current_interactable as CourtNPC).character_id
	if _current_interactable.name == "VarganInteract":
		return "vargan"
	return ""

func _unhandled_input(event: InputEvent) -> void:
	if not active_control:
		return
	if event is InputEventKey and event.keycode == KEY_ALT:
		if event.pressed:
			set_keep_mouse_captured(false)
		elif active_control:
			set_keep_mouse_captured(true)
	elif event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_R:
		first_person_mode = not first_person_mode
		spring_arm.spring_length = 0.0 if first_person_mode else 4.2
		if rig != null:
			rig.set_first_person_culled(first_person_mode)
		CampaignState.add_chronicle("Camera View: First-Person (FPS) inside Blackthorne Keep." if first_person_mode else "Camera View: Third-Person (TPS) inside Blackthorne Keep.")
	elif event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT and not _mouse_captured_in_keep and not GameSettings._is_automated_cli():
		set_keep_mouse_captured(true)
	if event is InputEventMouseMotion and (_mouse_captured_in_keep or Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT)):
		_yaw -= event.relative.x * 0.0045 * GameSettings.camera_sensitivity
		_pitch = clampf(_pitch - event.relative.y * 0.0035 * GameSettings.camera_sensitivity, -0.85, 0.45)
	elif event.is_action_pressed(&"crouch"):
		if GameSettings.toggle_crouch:
			_try_set_crouch(not is_crouching)
		else:
			_try_set_crouch(true)
	elif event.is_action_released(&"crouch") and not GameSettings.toggle_crouch:
		_try_set_crouch(false)
	elif event.is_action_pressed(&"inspect_weapon"):
		if rig != null:
			rig.play_anim(WeaponSocketRig.ANIM_ATTACK, true)
			AudioManager.play_sfx("sword-draw")
	elif event.is_action_pressed(&"interact"):
		if _current_interactable != null and is_instance_valid(_current_interactable):
			if _current_interactable.has_method("on_interact"):
				_current_interactable.call("on_interact", self)

func _try_set_crouch(want: bool) -> void:
	if not want and stand_check != null and stand_check.is_colliding():
		return
	is_crouching = want

func _physics_process(delta: float) -> void:
	if not active_control:
		return
	# Apply camera pivot transforms smoothly
	yaw_pivot.rotation.y = _yaw
	pitch_pivot.rotation.x = _pitch
	var target_eye_y: float = (1.12 if is_crouching else 1.62) - _cam_dip
	yaw_pivot.position.y = lerpf(yaw_pivot.position.y, target_eye_y, 1.0 - exp(-12.0 * delta))
	_cam_dip = lerpf(_cam_dip, 0.0, 1.0 - exp(-10.0 * delta))

	# Coyote & Jump Input Buffer (Rules #128, #129)
	if is_on_floor():
		if not _was_on_floor and velocity.y < -3.0:
			_cam_dip = clampf(absf(velocity.y) * 0.04, 0.0, 0.25) * GameSettings.camera_shake_scale
		_coyote_timer = COYOTE_MAX
	else:
		_coyote_timer = maxf(0.0, _coyote_timer - delta)
		velocity.y -= GRAVITY * delta
	_was_on_floor = is_on_floor()

	if Input.is_action_just_pressed(&"jump"):
		_jump_buffer = JUMP_BUFFER_MAX
	else:
		_jump_buffer = maxf(0.0, _jump_buffer - delta)

	if _jump_buffer > 0.0 and _coyote_timer > 0.0:
		velocity.y = JUMP_VEL
		_jump_buffer = 0.0
		_coyote_timer = 0.0

	# Smooth camera clearance & zero-clipping guard (culls entire body to SHADOWS_ONLY whenever arm < 0.92m or FPS mode active!)
	var hit_len: float = 0.0 if first_person_mode else spring_arm.get_hit_length()
	var shoulder_shift: float = 0.0 if first_person_mode else lerpf(0.32, 0.0, clampf((hit_len - 0.65) / 0.70, 0.0, 1.0))
	pitch_pivot.position.x = lerpf(pitch_pivot.position.x, shoulder_shift, 1.0 - exp(-12.0 * delta))
	if rig != null:
		rig.set_first_person_culled(first_person_mode or hit_len < 0.92)

	# Directional input relative to YawPivot
	var inp: Vector2 = Input.get_vector(&"move_left", &"move_right", &"move_forward", &"move_back")
	var wish_dir: Vector3 = (Basis(Vector3.UP, _yaw) * Vector3(inp.x, 0.0, inp.y)).normalized()
	var sprinting: bool = Input.is_action_pressed(&"sprint") and not is_crouching and wish_dir.length() > 0.1
	var max_spd: float = CROUCH_SPEED if is_crouching else (SPRINT_SPEED if sprinting else MOVE_SPEED)

	var horiz := Vector3(velocity.x, 0.0, velocity.z)
	if wish_dir.length() > 0.01:
		var accel: float = GROUND_ACCEL if is_on_floor() else (GROUND_ACCEL * AIR_ACCEL_MULT)
		horiz = horiz.move_toward(wish_dir * max_spd, accel * delta)
		var target_b: Basis = Basis.looking_at(wish_dir, Vector3.UP)
		rig.basis = rig.basis.slerp(target_b, 1.0 - exp(-12.0 * delta))
	else:
		if is_on_floor():
			horiz = horiz.move_toward(Vector3.ZERO, GROUND_FRICTION * delta)

	# Drive real AnimationTree locomotion blendspace + natural arms-down posture (zero frozen A-pose glide!)
	if _armory_preview_timer > 0.0:
		_armory_preview_timer = maxf(0.0, _armory_preview_timer - delta)
		if is_zero_approx(_armory_preview_timer) and rig != null:
			rig.set_keep_sheathed(true)
	var speed_ratio: float = clampf(horiz.length() / SPRINT_SPEED, 0.0, 1.0)
	rig.update_locomotion_blend(speed_ratio)
	rig.set_cape_motion(speed_ratio)

	velocity.x = horiz.x
	velocity.z = horiz.z
	move_and_slide()

	# Smooth sprint FOV kick (Rule #137)
	var target_fov: float = BASE_FOV + (6.0 if sprinting else 0.0)
	camera.fov = lerpf(camera.fov, target_fov, 1.0 - exp(-8.0 * delta))

	_update_interaction_ray()

func _update_interaction_ray() -> void:
	# Strict camera-forward cone + Layer-1 LOS interactable selector (NEVER targets Eldar or NPCs behind camera!)
	var space: PhysicsDirectSpaceState3D = get_world_3d().direct_space_state
	var sphere := SphereShape3D.new()
	sphere.radius = 3.2
	var q := PhysicsShapeQueryParameters3D.new()
	q.shape = sphere
	q.transform = Transform3D(Basis.IDENTITY, global_position + Vector3(0.0, 1.0, 0.0))
	q.collision_mask = (1 << 5) # Layer 6: Interact
	q.exclude = [get_rid()]
	var hits: Array[Dictionary] = space.intersect_shape(q, 16)

	var cam_fwd: Vector3 = -camera.global_transform.basis.z if camera != null else -rig.global_transform.basis.z
	cam_fwd.y = 0.0
	cam_fwd = cam_fwd.normalized() if cam_fwd.length_squared() > 0.001 else Vector3.FORWARD
	var eye_pos: Vector3 = global_position + Vector3(0.0, 1.35, 0.0)

	var best_node: Node = null
	var best_score: float = 9999.0
	for h: Dictionary in hits:
		var col_obj: Object = h.get("collider")
		if not (col_obj is Node3D) or col_obj == self:
			continue
		var n3: Node3D = col_obj as Node3D
		if not n3.has_method("get_interact_label"):
			continue
		if n3 is CourtNPC and (n3 as CourtNPC).character_id == "eldar_garamov":
			continue
		var lbl_chk: String = str(n3.call("get_interact_label"))
		if lbl_chk.contains("Eldar Garamov"):
			continue
		var delta_v: Vector3 = n3.global_position - global_position
		delta_v.y = 0.0
		var dist: float = delta_v.length()
		if dist > 3.0:
			continue
		var facing_dot: float = 1.0 if dist < 0.55 else cam_fwd.dot(delta_v / dist)
		var min_dot: float = 0.58 if dist < 1.35 else 0.72
		if facing_dot <= min_dot:
			continue
		# Line-of-sight check against solid architecture (Layer 1) without letting a prop's own solid body occlude its trigger!
		var target_pt: Vector3 = n3.global_position + Vector3(0.0, 0.85, 0.0)
		var los_q := PhysicsRayQueryParameters3D.create(eye_pos, target_pt, 1, [get_rid()])
		var los_hit: Dictionary = space.intersect_ray(los_q)
		if not los_hit.is_empty():
			var hit_col: Object = los_hit.get("collider")
			var hit_pos: Vector3 = los_hit.get("position", target_pt) as Vector3
			if hit_col != n3 and hit_pos.distance_to(target_pt) > 0.72:
				continue
		var npc_bonus: float = -0.35 if (n3 is CourtNPC) else 0.0
		var score: float = dist - (facing_dot * 3.2) + npc_bonus
		if score < best_score:
			best_score = score
			best_node = n3

	if best_node != null:
		_current_interactable = best_node
		var lbl: String = str(_current_interactable.call("get_interact_label"))
		var key_hint: String = "[X]" if Events.using_gamepad else "[E]"
		Events.interact_prompt_changed.emit("%s %s" % [key_hint, lbl], true)
		return

	if _current_interactable != null:
		_current_interactable = null
		Events.interact_prompt_changed.emit("", false)
