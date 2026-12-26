extends Node
## Events — Global Cross-System Signal Bus (4th and final Autoload per Rule #241).
## Also ensures programmatic InputMap registration & AudioServer bus setup on boot.

signal damage_dealt(target_pos: Vector3, amount: float, is_crit: bool, from_friendly: bool)
signal player_hit_from(attacker_pos: Vector3, amount: float)
signal unit_killed(unit_name: String, friendly: bool, world_pos: Vector3)
signal weapon_equipped(weapon_id: String, hand: String)
signal interact_prompt_changed(prompt_text: String, visible: bool)
signal parley_requested(character_id: String)
signal keep_mode_requested(active: bool)
signal archive_requested()
signal battle_requested(enemy_name: String)
signal duel_requested(opponent_spec: Dictionary)
signal cedric_choice_requested()
signal input_device_changed(is_gamepad: bool)
signal telemetry_toggled(visible: bool)
signal dev_console_toggled(visible: bool)
signal settings_changed()

var using_gamepad: bool = false

func _ready() -> void:
	_register_input_map()
	AudioBusSetup.configure_buses()
	GameSettings.load_settings()

func _input(event: InputEvent) -> void:
	if event is InputEventJoypadButton or (event is InputEventJoypadMotion and absf(event.axis_value) > 0.25):
		if not using_gamepad:
			using_gamepad = true
			input_device_changed.emit(true)
	elif event is InputEventKey or event is InputEventMouseButton:
		if using_gamepad:
			using_gamepad = false
			input_device_changed.emit(false)

func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_CLOSE_REQUEST:
		GameSettings.save_settings()
		get_tree().quit()

func _register_input_map() -> void:
	var key_bindings: Dictionary = {
		&"move_forward": [KEY_W, KEY_UP],
		&"move_back": [KEY_S, KEY_DOWN],
		&"move_left": [KEY_A, KEY_LEFT],
		&"move_right": [KEY_D, KEY_RIGHT],
		&"sprint": [KEY_SHIFT],
		&"crouch": [KEY_CTRL],
		&"jump": [KEY_SPACE],
		&"interact": [KEY_E],
		&"inspect_weapon": [KEY_F],
		&"toggle_keep": [KEY_K],
		&"order_hold": [KEY_F1],
		&"order_shieldwall": [KEY_F2],
		&"order_charge": [KEY_F3],
		&"order_volley": [KEY_F4],
		&"debug_freecam": [KEY_F12],
		&"dev_console": [KEY_QUOTELEFT],
		&"toggle_telemetry": [KEY_F3],
		&"pause_menu": [KEY_ESCAPE],
	}
	for action_name: StringName in key_bindings.keys():
		if not InputMap.has_action(action_name):
			InputMap.add_action(action_name)
		var keys: Array = key_bindings[action_name]
		for k: int in keys:
			var ev := InputEventKey.new()
			ev.physical_keycode = k as Key
			if not InputMap.action_has_event(action_name, ev):
				InputMap.action_add_event(action_name, ev)

	# Mouse combat actions
	_ensure_mouse_action(&"attack_primary", MOUSE_BUTTON_LEFT)
	_ensure_mouse_action(&"block_aim", MOUSE_BUTTON_RIGHT)

	# Gamepad core bindings for instant KBM/controller hot-swap
	_ensure_joy_action(&"jump", JOY_BUTTON_A)
	_ensure_joy_action(&"interact", JOY_BUTTON_X)
	_ensure_joy_action(&"crouch", JOY_BUTTON_B)
	_ensure_joy_action(&"inspect_weapon", JOY_BUTTON_Y)
	_ensure_joy_action(&"pause_menu", JOY_BUTTON_START)

func _ensure_mouse_action(action_name: StringName, btn: MouseButton) -> void:
	if not InputMap.has_action(action_name):
		InputMap.add_action(action_name)
	var ev := InputEventMouseButton.new()
	ev.button_index = btn
	if not InputMap.action_has_event(action_name, ev):
		InputMap.action_add_event(action_name, ev)

func _ensure_joy_action(action_name: StringName, btn: JoyButton) -> void:
	if not InputMap.has_action(action_name):
		InputMap.add_action(action_name)
	var ev := InputEventJoypadButton.new()
	ev.button_index = btn
	if not InputMap.action_has_event(action_name, ev):
		InputMap.action_add_event(action_name, ev)
