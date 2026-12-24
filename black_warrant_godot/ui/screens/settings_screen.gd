class_name SettingsScreen
extends VBoxContainer
## SettingsScreen — Crafted Vulkan Forward+, Audio Bus & Accessibility Screen persisted to user://settings.cfg.

signal saved_and_closed()

func _ready() -> void:
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_theme_constant_override("separation", 14)

	var chk_vsync := CheckButton.new()
	chk_vsync.text = "VSync (Lock Frame Pacing)"
	chk_vsync.button_pressed = GameSettings.vsync_enabled
	chk_vsync.toggled.connect(func(v: bool) -> void:
		GameSettings.vsync_enabled = v
		GameSettings.apply_settings()
	)
	add_child(chk_vsync)

	var chk_crouch := CheckButton.new()
	chk_crouch.text = "Accessibility: Toggle Crouch (Off = Hold Ctrl)"
	chk_crouch.button_pressed = GameSettings.toggle_crouch
	chk_crouch.toggled.connect(func(v: bool) -> void: GameSettings.toggle_crouch = v)
	add_child(chk_crouch)

	var chk_tel := CheckButton.new()
	chk_tel.text = "Performance Telemetry Overlay (FPS · Draw Calls · Orphan Nodes)"
	chk_tel.toggled.connect(func(v: bool) -> void: Events.telemetry_toggled.emit(v))
	add_child(chk_tel)

	_add_slider("Master Audio Bus", GameSettings.master_vol, func(v: float) -> void:
		GameSettings.master_vol = v
		GameSettings.apply_settings()
	)
	_add_slider("Music Bus (40 MP3 Tracks)", GameSettings.music_vol, func(v: float) -> void:
		GameSettings.music_vol = v
		GameSettings.apply_settings()
	)
	_add_slider("SFX Bus (Steel, Horns, Parley)", GameSettings.sfx_vol, func(v: float) -> void:
		GameSettings.sfx_vol = v
		GameSettings.apply_settings()
	)

	var spacer := Control.new()
	spacer.size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_child(spacer)

	var b_save := Button.new()
	b_save.text = "Save Sovereign Settings"
	b_save.custom_minimum_size = Vector2(260, 44)
	b_save.add_theme_stylebox_override("normal", UITokens.make_brass_primary_style())
	b_save.add_theme_font_override("font", UITokens.font_display())
	b_save.pressed.connect(func() -> void:
		GameSettings.save_settings()
		saved_and_closed.emit()
	)
	add_child(b_save)

func _add_slider(label_text: String, initial_val: float, on_change: Callable) -> void:
	var hb := HBoxContainer.new()
	hb.add_theme_constant_override("separation", 14)
	add_child(hb)
	var lbl := Label.new()
	lbl.text = label_text
	lbl.custom_minimum_size = Vector2(260, 0)
	UITokens.style_ui_label(lbl, 15, UITokens.IVORY)
	hb.add_child(lbl)
	var sl := HSlider.new()
	sl.min_value = 0.0
	sl.max_value = 1.0
	sl.step = 0.05
	sl.value = initial_val
	sl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sl.value_changed.connect(on_change)
	hb.add_child(sl)
