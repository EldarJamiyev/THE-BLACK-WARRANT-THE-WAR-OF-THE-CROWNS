class_name EldarController
extends CharacterBody3D
## EldarController — Shared tactical Action Controller for Keep3D, Duel3D & Battle3D (Rules #126-#150).
## Supports [R] FPS/TPS toggle with visible First-Person gauntlets+weapon viewmodel, 4-directional mouse-vector
## melee attacks, RMB directional shield block + 0.22s Perfect Parry, feint-cancel, [E] Shield Bash & Keep interaction.

signal combat_swing_tick(blade_base: Vector3, blade_tip: Vector3, attack_dir: int, damage: float)
signal combat_bash_triggered(origin: Vector3, forward_dir: Vector3)
signal ranged_bolt_fired(origin: Vector3, velocity: Vector3, damage: float)
signal mount_toggle_requested()
signal mouse_capture_changed(captured: bool)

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
var fps_viewmodel: FpsViewmodelRig
var col_shape: CollisionShape3D
var stand_check: ShapeCast3D
var inventory: InventoryResource
var combat_state: DirectionalCombatState = DirectionalCombatState.new()
var ranged_ctrl: RangedWeaponController = RangedWeaponController.new()
var active_loadout_idx: int = 0 # 0=Sword&Shield, 1=Halberd/Lance, 2=Siege Crossbow
var mounted_on: MountController3D = null

var active_control: bool = false
var combat_enabled: bool = false
var is_crouching: bool = false
var first_person_mode: bool = false
var _coyote_timer: float = 0.0
var _jump_buffer: float = 0.0
var _was_on_floor: bool = true
var _cam_dip: float = 0.0
var _yaw: float = 0.0
var _pitch: float = -0.22
var _current_interactable: Node = null
var _locked_prompt_target: Node = null
var _locked_prompt_label: String = ""
var _armory_preview_timer: float = 0.0
var _lmb_held: bool = false
var _rmb_held: bool = false
var _hit_shake: float = 0.0
var _cam_obstacle_lift: float = 0.0
var _smooth_hit_len: float = 4.2
var _eldar_fade_mats: Array[BaseMaterial3D] = []
var _eldar_fade_meshes: Array[MeshInstance3D] = []
var _eldar_is_fading: bool = false
var _interact_sphere: SphereShape3D = null
var _interact_query: PhysicsShapeQueryParameters3D = null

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

	# Pre-allocate reusable interaction sweep shape & query once in _ready() (zero per-tick GC allocations!)
	_interact_sphere = SphereShape3D.new()
	_interact_sphere.radius = 3.2
	_interact_query = PhysicsShapeQueryParameters3D.new()
	_interact_query.shape = _interact_sphere
	_interact_query.collision_mask = (1 << 5) # Layer 6: Interact
	_interact_query.exclude = [get_rid()]

	# Real rigged Eldar Garamov loaded strictly via Vault.get_character_glb("eldar_garamov") across Keep3D, Duel3D & Battle3D!
	rig = WeaponSocketRig.new()
	rig.name = "EldarKeepRig"
	add_child(rig)
	var eldar_glb: String = Vault.get_character_glb("eldar_garamov")
	rig.setup_character(eldar_glb)
	rig.calibrate_medieval_materials(false)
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
	cam_sphere.radius = 0.24
	spring_arm.shape = cam_sphere
	spring_arm.spring_length = 4.2
	spring_arm.margin = 0.22
	spring_arm.collision_mask = 1
	spring_arm.add_excluded_object(get_rid())
	pitch_pivot.add_child(spring_arm)
	_cache_eldar_soft_fade_materials(rig)

	camera = Camera3D.new()
	camera.fov = BASE_FOV
	camera.far = 260.0
	spring_arm.add_child(camera)

	# Authentic First-Person Viewmodel attached to Camera3D (visible in [R] FPS mode, never an empty camera!)
	fps_viewmodel = FpsViewmodelRig.new()
	fps_viewmodel.name = "FpsViewmodelRig"
	camera.add_child(fps_viewmodel)
	fps_viewmodel.sync_equipped_weapons(CampaignState.equipped_right_weapon, CampaignState.equipped_left_weapon, combat_enabled)

	# Build per-rig cloned locomotion tracks (upper arms unlocked so Walk NEVER forces 45-deg scarecrow arms!)
	rig.setup_locomotion_blend_tree()
	combat_state.reset(160.0, not CampaignState.equipped_left_weapon.is_empty())

func set_combat_mode(enabled: bool, max_hp_val: float = 160.0) -> void:
	combat_enabled = enabled
	_lmb_held = false
	_rmb_held = false
	active_loadout_idx = 0
	ranged_ctrl.reset(24)
	var has_sh: bool = not CampaignState.equipped_left_weapon.is_empty()
	combat_state.reset(max_hp_val, has_sh)
	if rig != null:
		rig.set_keep_sheathed(not enabled)
		rig.set_combat_upper_body_pose(enabled, int(combat_state.phase), int(combat_state.selected_dir), 0.0, has_sh)
		if not enabled:
			rig.set_stance_mode(&"keep_relaxed")
	if fps_viewmodel != null:
		fps_viewmodel.sync_equipped_weapons(CampaignState.equipped_right_weapon, CampaignState.equipped_left_weapon, enabled)

func is_ranged_loadout_active() -> bool:
	return combat_enabled and active_loadout_idx == 2

func select_combat_loadout(idx: int) -> void:
	if not combat_enabled:
		return
	active_loadout_idx = posmod(idx, 3)
	ranged_ctrl.cancel_aim()
	var w_right: String = "wpn_garamov_longsword"
	var show_left: bool = true
	if active_loadout_idx == 1:
		w_right = "wpn_black_banner_halberd"
		show_left = false
	elif active_loadout_idx == 2:
		w_right = "wpn_heavy_crossbow"
		show_left = false
	equip_weapon_id(w_right)
	combat_state.has_shield = show_left
	if fps_viewmodel != null:
		fps_viewmodel.sync_equipped_weapons(w_right, CampaignState.equipped_left_weapon if show_left else "", combat_enabled)
	if rig != null:
		if rig.left_weapon_mount != null:
			rig.left_weapon_mount.visible = show_left and (not rig._head_hidden)
		if active_loadout_idx == 2:
			rig.set_combat_upper_body_pose(false)
			rig.set_stance_mode(&"crossbow_aim")
		else:
			rig.set_combat_upper_body_pose(true, int(combat_state.phase), int(combat_state.selected_dir), 0.0, show_left)
	AudioManager.play_sfx("sword-draw")

func set_mounted_on(mount: MountController3D) -> void:
	mounted_on = mount
	if col_shape != null:
		col_shape.disabled = (mounted_on != null)
	if mounted_on != null:
		velocity = Vector3.ZERO
		if spring_arm != null and not first_person_mode:
			spring_arm.spring_length = 4.65
	elif spring_arm != null and not first_person_mode:
		spring_arm.spring_length = 3.65 if combat_enabled else 4.2

func set_first_person_mode(fps_on: bool) -> void:
	first_person_mode = fps_on
	if spring_arm != null:
		spring_arm.spring_length = 0.0 if first_person_mode else (3.65 if combat_enabled else 4.2)
	if rig != null:
		rig.set_first_person_culled(first_person_mode)
	if fps_viewmodel != null:
		fps_viewmodel.visible = first_person_mode
		var show_w: bool = combat_enabled or _armory_preview_timer > 0.0
		var show_sh: String = CampaignState.equipped_left_weapon if (not combat_enabled or active_loadout_idx == 0) else ""
		fps_viewmodel.sync_equipped_weapons(CampaignState.equipped_right_weapon, show_sh, show_w)

func add_camera_shake(amount: float) -> void:
	_hit_shake = maxf(_hit_shake, amount * GameSettings.camera_shake_scale)

var _mouse_captured_in_keep: bool = false

func set_keep_mouse_captured(captured: bool) -> void:
	if GameSettings._is_automated_cli():
		_mouse_captured_in_keep = false
		mouse_capture_changed.emit(false)
		return
	_mouse_captured_in_keep = captured
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED if captured else Input.MOUSE_MODE_VISIBLE
	mouse_capture_changed.emit(captured)

func equip_weapon_id(wid: String) -> void:
	if wid.is_empty() or rig == null:
		return
	var wd: WeaponData = WeaponData.make_preset(wid)
	rig.equip_weapon(wd)
	if wd.socket_bone == &"weapon_socket_l":
		CampaignState.equipped_left_weapon = wid
	else:
		CampaignState.equipped_right_weapon = wid
	if rig.is_keep_sheathed and not combat_enabled:
		rig.set_keep_sheathed(true)
	if fps_viewmodel != null:
		fps_viewmodel.sync_equipped_weapons(CampaignState.equipped_right_weapon, CampaignState.equipped_left_weapon, combat_enabled or _armory_preview_timer > 0.0)

func cycle_armory_weapon() -> String:
	if inventory == null or inventory.slots.is_empty():
		return ""
	var right_ids: Array[String] = ["wpn_garamov_longsword", "wpn_black_banner_halberd", "wpn_heavy_crossbow"]
	var cur_idx: int = right_ids.find(CampaignState.equipped_right_weapon)
	var next_id: String = right_ids[(cur_idx + 1) % right_ids.size()]
	equip_weapon_id(next_id)
	# Briefly draw ONLY the newly equipped right-hand weapon indoors in upright guard stance (never clips into flagstones!)
	if rig != null:
		rig.set_keep_sheathed(true)
		if rig.right_weapon_mount != null:
			rig.right_weapon_mount.visible = true
		rig.set_stance_mode(&"halberd_guard")
		_armory_preview_timer = 3.5
	AudioManager.play_sfx("sword-draw")
	return WeaponData.make_preset(next_id).display_name

func get_focused_interactable_id() -> String:
	var target_n: Node = _locked_prompt_target if (_locked_prompt_target != null and is_instance_valid(_locked_prompt_target)) else _current_interactable
	if target_n == null or not is_instance_valid(target_n):
		return ""
	if target_n is CourtNPC:
		return (target_n as CourtNPC).character_id
	if target_n.name == "VarganInteract":
		return "vargan"
	return target_n.name

func trigger_focused_interact() -> bool:
	## Executes strictly the exact cached _locked_prompt_target displayed on the HUD prompt (zero Aliya->Korvin mismatch!).
	var target_n: Node = _locked_prompt_target if (_locked_prompt_target != null and is_instance_valid(_locked_prompt_target)) else _current_interactable
	if target_n != null and is_instance_valid(target_n) and target_n.has_method("on_interact"):
		target_n.call("on_interact", self)
		return true
	return false

func _unhandled_input(event: InputEvent) -> void:
	if not active_control:
		return
	if mounted_on != null and is_instance_valid(mounted_on):
		mounted_on.handle_mount_input(event)
	if event is InputEventKey and event.keycode == KEY_ALT:
		if event.pressed:
			set_keep_mouse_captured(false)
		elif active_control:
			set_keep_mouse_captured(true)
	elif event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_R:
		set_first_person_mode(not first_person_mode)
		CampaignState.add_chronicle("Camera View: First-Person (FPS) Viewmodel Active." if first_person_mode else "Camera View: Third-Person (TPS) Action Camera.")
	elif event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_Z and combat_enabled:
		select_combat_loadout(active_loadout_idx + 1)
	elif event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_F and combat_enabled:
		mount_toggle_requested.emit()
	elif event is InputEventMouseButton:
		var mb: InputEventMouseButton = event as InputEventMouseButton
		if combat_enabled and mb.pressed and (mb.button_index == MOUSE_BUTTON_WHEEL_UP or mb.button_index == MOUSE_BUTTON_WHEEL_DOWN):
			select_combat_loadout(active_loadout_idx + (1 if mb.button_index == MOUSE_BUTTON_WHEEL_UP else -1))
			return
		if mb.pressed and mb.button_index == MOUSE_BUTTON_LEFT and not _mouse_captured_in_keep and not GameSettings._is_automated_cli():
			set_keep_mouse_captured(true)
			if not combat_enabled:
				return
		if combat_enabled:
			if is_ranged_loadout_active():
				if mb.button_index == MOUSE_BUTTON_LEFT:
					_lmb_held = mb.pressed
					if mb.pressed:
						ranged_ctrl.begin_aim()
					else:
						fire_crossbow_shot()
				elif mb.button_index == MOUSE_BUTTON_RIGHT and mb.pressed:
					ranged_ctrl.cancel_aim()
			else:
				if mb.button_index == MOUSE_BUTTON_LEFT:
					_lmb_held = mb.pressed
					if mb.pressed:
						if combat_state.begin_chamber(combat_state.selected_dir):
							AudioManager.play_sfx("sword-draw")
					else:
						combat_state.release_swing()
				elif mb.button_index == MOUSE_BUTTON_RIGHT:
					_rmb_held = mb.pressed
					if mb.pressed:
						combat_state.begin_block(combat_state.selected_dir)
					else:
						combat_state.end_block()
	elif event is InputEventMouseMotion and (_mouse_captured_in_keep or Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT)):
		var mm: InputEventMouseMotion = event as InputEventMouseMotion
		_yaw -= mm.relative.x * 0.0045 * GameSettings.camera_sensitivity
		_pitch = clampf(_pitch - mm.relative.y * 0.0035 * GameSettings.camera_sensitivity, -0.85, 0.45)
		if combat_enabled and (combat_state.phase == DirectionalCombatState.CombatPhase.IDLE or combat_state.phase == DirectionalCombatState.CombatPhase.BLOCKING):
			combat_state.selected_dir = DirectionalCombatState.select_direction_from_mouse(mm.relative, combat_state.selected_dir)
			if combat_state.phase == DirectionalCombatState.CombatPhase.BLOCKING:
				combat_state.block_dir = combat_state.selected_dir
	elif event.is_action_pressed(&"crouch"):
		if GameSettings.toggle_crouch:
			_try_set_crouch(not is_crouching)
		else:
			_try_set_crouch(true)
	elif event.is_action_released(&"crouch") and not GameSettings.toggle_crouch:
		_try_set_crouch(false)
	elif event.is_action_pressed(&"inspect_weapon"):
		if combat_enabled:
			if combat_state.trigger_shield_bash():
				AudioManager.play_sfx("sword-draw")
				combat_bash_triggered.emit(global_position + Vector3(0.0, 1.15, 0.0), -Basis(Vector3.UP, _yaw).z)
		elif rig != null:
			rig.play_anim(WeaponSocketRig.ANIM_ATTACK, true)
			AudioManager.play_sfx("sword-draw")
	elif event.is_action_pressed(&"interact"):
		if combat_enabled:
			if combat_state.trigger_shield_bash():
				AudioManager.play_sfx("sword-draw")
				combat_bash_triggered.emit(global_position + Vector3(0.0, 1.15, 0.0), -Basis(Vector3.UP, _yaw).z)
		else:
			trigger_focused_interact()

func fire_crossbow_shot() -> Dictionary:
	if not is_ranged_loadout_active():
		return {}
	var aim_f: Vector3 = -camera.global_transform.basis.z if camera != null else -Basis(Vector3.UP, _yaw).z
	var muzzle: Vector3 = (camera.global_position if camera != null else (global_position + Vector3(0.0, 1.55, 0.0))) + aim_f * 0.65
	var shot: Dictionary = ranged_ctrl.release_shot(muzzle, aim_f)
	if not shot.is_empty():
		AudioManager.play_sfx("crossbow-volley")
		ranged_bolt_fired.emit(shot["origin"] as Vector3, shot["velocity"] as Vector3, float(shot["damage"]))
	return shot

func _try_set_crouch(want: bool) -> void:
	if not want and stand_check != null and stand_check.is_colliding():
		return
	is_crouching = want

func _physics_process(delta: float) -> void:
	if not active_control:
		return
	# Apply camera pivot transforms smoothly (with subtle combat impact shake)
	_hit_shake = maxf(0.0, _hit_shake - delta * 3.8)
	var shake_off := Vector3(randf_range(-1.0, 1.0), randf_range(-0.8, 0.8), 0.0) * _hit_shake * 0.08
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

	# Smooth SpringArm3D obstacle slide-over on benches/low furniture + soft alpha camera-distance fade (no Bayer dither!)
	var raw_hit: float = spring_arm.get_hit_length()
	var target_hit: float = 0.0 if first_person_mode else (raw_hit if raw_hit > 0.01 else spring_arm.spring_length)
	_smooth_hit_len = lerpf(_smooth_hit_len, target_hit, 1.0 - exp(-14.0 * delta))
	var obstructed: bool = (not first_person_mode) and (target_hit < spring_arm.spring_length - 0.35)
	var desired_lift: float = clampf((spring_arm.spring_length - target_hit) * 0.22, 0.0, 0.58) if obstructed else 0.0
	_cam_obstacle_lift = lerpf(_cam_obstacle_lift, desired_lift, 1.0 - exp(-8.5 * delta))
	var shoulder_shift: float = 0.0 if first_person_mode else (0.42 if combat_enabled else lerpf(0.32, 0.0, clampf((_smooth_hit_len - 0.72) / 0.75, 0.0, 1.0)))
	pitch_pivot.position.x = lerpf(pitch_pivot.position.x, shoulder_shift, 1.0 - exp(-12.0 * delta)) + shake_off.x
	pitch_pivot.position.y = _cam_obstacle_lift + shake_off.y
	var show_fps: bool = first_person_mode or _smooth_hit_len < 0.78
	if rig != null:
		rig.set_first_person_culled(show_fps)
		var eldar_alpha: float = 1.0 if show_fps else clampf((_smooth_hit_len - 0.78) / 0.52, 0.0, 1.0)
		_apply_eldar_soft_fade(eldar_alpha)
	if fps_viewmodel != null:
		fps_viewmodel.visible = show_fps

	# Directional input relative to YawPivot (full 8-way locomotion)
	var inp: Vector2 = Input.get_vector(&"move_left", &"move_right", &"move_forward", &"move_back")
	var wish_dir: Vector3 = (Basis(Vector3.UP, _yaw) * Vector3(inp.x, 0.0, inp.y)).normalized()
	var sprinting: bool = Input.is_action_pressed(&"sprint") and not is_crouching and wish_dir.length() > 0.1 and (not combat_enabled or combat_state.phase == DirectionalCombatState.CombatPhase.IDLE)
	var block_slow: float = 0.68 if (combat_enabled and combat_state.phase == DirectionalCombatState.CombatPhase.BLOCKING) else 1.0
	var max_spd: float = (CROUCH_SPEED if is_crouching else (SPRINT_SPEED if sprinting else MOVE_SPEED)) * block_slow

	var horiz := Vector3(velocity.x, 0.0, velocity.z)
	if wish_dir.length() > 0.01:
		var accel: float = GROUND_ACCEL if is_on_floor() else (GROUND_ACCEL * AIR_ACCEL_MULT)
		horiz = horiz.move_toward(wish_dir * max_spd, accel * delta)
		if not combat_enabled:
			var target_b: Basis = Basis.looking_at(wish_dir, Vector3.UP).orthonormalized()
			var cur_q: Quaternion = rig.basis.orthonormalized().get_rotation_quaternion()
			rig.basis = Basis(cur_q.slerp(target_b.get_rotation_quaternion(), 1.0 - exp(-12.0 * delta))).orthonormalized()
	else:
		if is_on_floor():
			horiz = horiz.move_toward(Vector3.ZERO, GROUND_FRICTION * delta)

	# In combat mode, Eldar (+Z character forward) always faces straight toward his camera aim (-Z) cleanly!
	if combat_enabled and rig != null:
		var aim_fwd: Vector3 = -Basis(Vector3.UP, _yaw).z
		var aim_b: Basis = Basis.looking_at(-aim_fwd, Vector3.UP).orthonormalized()
		var cur_q2: Quaternion = rig.basis.orthonormalized().get_rotation_quaternion()
		rig.basis = Basis(cur_q2.slerp(aim_b.get_rotation_quaternion(), 1.0 - exp(-16.0 * delta))).orthonormalized()

	# Step tactical 4-directional combat & manual Crossbow state
	var is_mounted: bool = mounted_on != null and is_instance_valid(mounted_on)
	var eff_speed: float = absf(mounted_on.current_speed) if is_mounted else horiz.length()
	if combat_enabled:
		ranged_ctrl.step(delta, eff_speed, is_mounted)
		if is_ranged_loadout_active():
			if rig != null:
				rig.set_combat_upper_body_pose(false)
				rig.set_stance_mode(&"crossbow_aim")
		else:
			if _rmb_held and combat_state.phase == DirectionalCombatState.CombatPhase.IDLE:
				combat_state.begin_block(combat_state.selected_dir)
			combat_state.step(delta)
			if rig != null:
				rig.set_combat_upper_body_pose(true, int(combat_state.phase), int(combat_state.active_dir if combat_state.phase == DirectionalCombatState.CombatPhase.CHAMBER or combat_state.phase == DirectionalCombatState.CombatPhase.ACTIVE else combat_state.selected_dir), combat_state.get_active_swing_progress(), combat_state.has_shield and combat_state.shield_hp > 0.0)
			if combat_state.phase == DirectionalCombatState.CombatPhase.ACTIVE and not combat_state.hit_registered_this_swing:
				var wd: WeaponData = rig.equipped_right if (rig != null and rig.equipped_right != null) else WeaponData.make_preset("wpn_garamov_longsword")
				var aim_f: Vector3 = -Basis(Vector3.UP, _yaw).z
				var blade_base: Vector3 = global_position + Vector3(0.0, 1.25, 0.0) + aim_f * 0.35
				var blade_tip: Vector3 = blade_base + aim_f * maxf(2.15 if is_mounted else 1.65, wd.reach_meters)
				var dmg: float = combat_state.compute_strike_damage(wd.base_damage, eff_speed, combat_state.active_dir)
				combat_swing_tick.emit(blade_base, blade_tip, int(combat_state.active_dir), dmg)
	else:
		if _armory_preview_timer > 0.0:
			_armory_preview_timer = maxf(0.0, _armory_preview_timer - delta)
			if is_zero_approx(_armory_preview_timer) and rig != null:
				rig.set_keep_sheathed(true)
				rig.set_stance_mode(&"keep_relaxed")

	# Drive real locomotion + arms-down posture & FPS viewmodel!
	var speed_ratio: float = 0.0 if is_mounted else clampf(horiz.length() / SPRINT_SPEED, 0.0, 1.0)
	if _armory_preview_timer <= 0.0 or combat_enabled:
		rig.update_locomotion_blend(speed_ratio)
	rig.set_cape_motion(clampf(eff_speed / 12.0, 0.0, 1.0))
	if fps_viewmodel != null and fps_viewmodel.visible:
		fps_viewmodel.update_viewmodel(delta, speed_ratio, combat_state if combat_enabled else null, combat_enabled or _armory_preview_timer > 0.0)

	if not is_mounted:
		velocity.x = horiz.x
		velocity.z = horiz.z
		move_and_slide()

	# Smooth sprint FOV kick (Rule #137)
	var target_fov: float = BASE_FOV + (6.0 if sprinting else 0.0)
	camera.fov = lerpf(camera.fov, target_fov, 1.0 - exp(-8.0 * delta))

	if not combat_enabled:
		_update_interaction_ray()

func _update_interaction_ray() -> void:
	# Strict camera-forward cone + Layer-1 LOS interactable selector (zero per-tick allocations!)
	if _interact_query == null:
		return
	var space: PhysicsDirectSpaceState3D = get_world_3d().direct_space_state
	_interact_query.transform = Transform3D(Basis.IDENTITY, global_position + Vector3(0.0, 1.0, 0.0))
	var hits: Array[Dictionary] = space.intersect_shape(_interact_query, 16)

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
		var max_dist: float = 2.75
		if n3 is KeepInteractable:
			max_dist = (n3 as KeepInteractable).max_interact_distance
		if n3.name == "ArchiveLecternInteract":
			max_dist = minf(max_dist, 1.40)
		if dist > max_dist:
			continue
		var facing_dot: float = 1.0 if (dist < 0.55 and n3.name != "ArchiveLecternInteract") else cam_fwd.dot(delta_v / maxf(dist, 0.001))
		var min_dot: float = 0.78 if n3.name == "ArchiveLecternInteract" else (0.65 if dist < 1.25 else 0.78)
		if n3 is KeepInteractable:
			min_dot = maxf(min_dot, (n3 as KeepInteractable).min_facing_dot) if n3.name == "ArchiveLecternInteract" else min_dot
		if facing_dot <= min_dot:
			continue
		# Line-of-sight check against solid architecture (Layer 1) without letting a prop's own solid body occlude its trigger!
		var target_pt: Vector3 = n3.global_position + Vector3(0.0, 0.85, 0.0)
		var los_q := PhysicsRayQueryParameters3D.create(eye_pos, target_pt, 1, [get_rid()])
		var los_hit: Dictionary = space.intersect_ray(los_q)
		if not los_hit.is_empty():
			var hit_col: Object = los_hit.get("collider")
			var hit_name: String = (hit_col as Node).name if (hit_col is Node) else ""
			var is_own_prop_body: bool = (
				(n3.name == "ArmoryInteract" and hit_name == "ArmoryRackSolidBody")
				or (n3.name == "ArchiveLecternInteract" and hit_name == "ArchiveLecternSolidBody")
				or (n3.name == "VarganInteract" and hit_name == "VarganSolidBody")
			)
			var hit_pos: Vector3 = los_hit.get("position", target_pt) as Vector3
			if not is_own_prop_body and hit_col != n3 and hit_pos.distance_to(target_pt) > 0.72:
				continue
		var stickiness: float = -0.22 if (n3 == _locked_prompt_target) else 0.0
		var npc_priority: float = -0.55 if (n3 is CourtNPC) else (0.45 if n3.name == "ArchiveLecternInteract" else 0.0)
		var score: float = dist - (facing_dot * 3.4) + stickiness + npc_priority
		if score < best_score:
			best_score = score
			best_node = n3

	if best_node != null:
		_current_interactable = best_node
		_locked_prompt_target = best_node
		var lbl: String = str(_locked_prompt_target.call("get_interact_label"))
		_locked_prompt_label = lbl
		var key_hint: String = "[X]" if Events.using_gamepad else "[E]"
		Events.interact_prompt_changed.emit("%s %s" % [key_hint, lbl], true)
		return

	if _current_interactable != null or _locked_prompt_target != null:
		_current_interactable = null
		_locked_prompt_target = null
		_locked_prompt_label = ""
		Events.interact_prompt_changed.emit("", false)

func _cache_eldar_soft_fade_materials(node: Node) -> void:
	if node == null:
		return
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		_eldar_fade_meshes.append(mi)
		if mi.mesh != null:
			for s_i: int in range(mi.mesh.get_surface_count()):
				var smat: Material = mi.get_active_material(s_i)
				if smat is BaseMaterial3D:
					var dup: BaseMaterial3D = smat.duplicate() as BaseMaterial3D
					mi.set_surface_override_material(s_i, dup)
					_eldar_fade_mats.append(dup)
	for c: Node in node.get_children():
		_cache_eldar_soft_fade_materials(c)

func _apply_eldar_soft_fade(alpha: float) -> void:
	var want_fade: bool = alpha < 0.995
	if not want_fade and not _eldar_is_fading:
		return
	_eldar_is_fading = want_fade
	for mi: MeshInstance3D in _eldar_fade_meshes:
		if is_instance_valid(mi):
			mi.transparency = 0.0
	for bm: BaseMaterial3D in _eldar_fade_mats:
		if is_instance_valid(bm):
			bm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA if want_fade else BaseMaterial3D.TRANSPARENCY_DISABLED
			var c: Color = bm.albedo_color
			c.a = alpha if want_fade else 1.0
			bm.albedo_color = c
