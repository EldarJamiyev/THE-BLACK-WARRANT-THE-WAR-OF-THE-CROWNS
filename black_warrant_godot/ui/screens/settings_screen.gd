class_name SettingsScreen
extends VBoxContainer
## SettingsScreen — 2-Column Crafted Sovereign Settings matching settings.jpeg:
## Left: Display/Telemetry & Controls cards with Wax-Crimson/Brass SovereignToggles.
## Right: Audio Buses card with Hammered-Brass Sliders & live JetBrains Mono %.
## Bottom: Aged Vellum contextual callout strip + Hammered-Brass Save CTA.

signal saved_and_closed()

var _lbl_callout: Label

func _ready() -> void:
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_theme_constant_override("separation", 18)

	# 2-Column Main Settings Grid
	var cols := HBoxContainer.new()
	cols.size_flags_vertical = Control.SIZE_EXPAND_FILL
	cols.add_theme_constant_override("separation", 28)
	add_child(cols)

	# LEFT COLUMN: Display & Telemetry + Controls & Accessibility
	var col_l := VBoxContainer.new()
	col_l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	col_l.add_theme_constant_override("separation", 12)
	cols.add_child(col_l)

	col_l.add_child(_make_ruled_title("DISPLAY & TELEMETRY"))
	col_l.add_child(_make_option_card(
		"Display Mode", "Borderless Fullscreen avoids Windows taskbar clipping",
		["Windowed", "Borderless Fullscreen", "Exclusive Fullscreen"],
		GameSettings.display_mode,
		func(idx: int) -> void:
			GameSettings.display_mode = idx
			GameSettings.apply_settings()
			_set_callout("Display Mode updated · Fullscreen prevents taskbar overlap on the bottom dock")
	))
	col_l.add_child(_make_option_card(
		"Resolution / Shadow & Fog Preset", "Applies resolution in Windowed mode and volcanic fog density",
		["Native · Balanced Fog", "1920x1080 · High Fog", "1600x900 · Crisp Medium", "1366x768 · Performance"],
		GameSettings.resolution_preset,
		func(idx: int) -> void:
			GameSettings.resolution_preset = idx
			GameSettings.fog_quality = 2 if idx == 1 else (0 if idx == 3 else 1)
			GameSettings.apply_settings()
			_set_callout("Display & Fog quality preset updated")
	))
	col_l.add_child(_make_toggle_card(
		"VSync (Lock Frame Pacing)", "", GameSettings.vsync_enabled,
		"VSync · Synchronizes frame pacing to monitor refresh rate",
		func(on: bool) -> void:
			GameSettings.vsync_enabled = on
			GameSettings.apply_settings()
	))
	col_l.add_child(_make_toggle_card(
		"Performance Telemetry Overlay", "FPS · Draw Calls · Orphan Nodes", false,
		"Telemetry · Displays live Vulkan frame time, draw calls (<1,500), and zero-orphan status",
		func(on: bool) -> void: Events.telemetry_toggled.emit(on)
	))

	var sp := Control.new()
	sp.custom_minimum_size = Vector2(0, 6)
	col_l.add_child(sp)

	col_l.add_child(_make_ruled_title("CONTROLS & ACCESSIBILITY"))
	col_l.add_child(_make_toggle_card(
		"Accessibility: Toggle Crouch", "Off = Hold Ctrl", GameSettings.toggle_crouch,
		"Toggle Crouch · Press Ctrl once to kneel in Blackthorne Keep, or disable to hold",
		func(on: bool) -> void: GameSettings.toggle_crouch = on
	))
	var sens_card := PanelContainer.new()
	sens_card.add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
	sens_card.add_child(_make_slider_row("atlas", "Camera Sensitivity", (GameSettings.camera_sensitivity - 0.5) / 1.5, func(v: float) -> void:
		GameSettings.camera_sensitivity = lerpf(0.5, 2.0, v)
		_set_callout("Camera Sensitivity · Orbit & Keep look speed set to %.2fx" % GameSettings.camera_sensitivity)
	))
	col_l.add_child(sens_card)

	# RIGHT COLUMN: Audio Buses Card
	var col_r := VBoxContainer.new()
	col_r.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	col_r.add_theme_constant_override("separation", 12)
	cols.add_child(col_r)

	col_r.add_child(_make_ruled_title("AUDIO BUSES"))

	var aud_card := PanelContainer.new()
	aud_card.add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
	col_r.add_child(aud_card)

	var avb := VBoxContainer.new()
	avb.add_theme_constant_override("separation", 20)
	aud_card.add_child(avb)

	avb.add_child(_make_slider_row("audio", "Master Audio Bus", GameSettings.master_vol, func(v: float) -> void:
		GameSettings.master_vol = v
		GameSettings.apply_settings()
		_set_callout("Master Bus · Soft-limited output governing all realm audio (%d%%)" % int(roundf(v * 100.0)))
	))
	avb.add_child(_make_slider_row("chronicle", "Music Bus (40 MP3 Tracks)", GameSettings.music_vol, func(v: float) -> void:
		GameSettings.music_vol = v
		GameSettings.apply_settings()
		_set_callout("Music Bus · Adaptive 40-track medieval orchestral soundtrack (%d%%)" % int(roundf(v * 100.0)))
	))
	avb.add_child(_make_slider_row("host", "SFX Bus (Steel, Horns, Parley)", GameSettings.sfx_vol, func(v: float) -> void:
		GameSettings.sfx_vol = v
		GameSettings.apply_settings()
		_set_callout("SFX Bus · Grounded steel clashes, war horns, hooves, and wax seals (%d%%)" % int(roundf(v * 100.0)))
	))

	# BOTTOM AGED VELLUM CONTEXT CALLOUT BANNER (matching settings.jpeg)
	var vellum := PanelContainer.new()
	vellum.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	add_child(vellum)

	var vhb := HBoxContainer.new()
	vhb.add_theme_constant_override("separation", 16)
	vellum.add_child(vhb)

	_lbl_callout = Label.new()
	_lbl_callout.text = "VSync · Synchronizes frame pacing to monitor refresh rate"
	_lbl_callout.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITokens.style_serif_label(_lbl_callout, 15, UITokens.INK_DARK)
	vhb.add_child(_lbl_callout)

	var eng_badge := PanelContainer.new()
	eng_badge.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	var eb_lbl := Label.new()
	eb_lbl.text = "GODOT 4.8 · VULKAN FORWARD+"
	UITokens.style_display_label(eb_lbl, 11, UITokens.INK_MUTED)
	eng_badge.add_child(eb_lbl)
	vhb.add_child(eng_badge)

	# FOOTER BAR: Profile Caption + Hammered-Brass Save CTA
	var foot := HBoxContainer.new()
	foot.add_theme_constant_override("separation", 14)
	add_child(foot)

	var cap := Label.new()
	cap.text = "All changes apply instantly upon saving · Profile: Sovereign Default"
	cap.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITokens.style_ui_label(cap, 13, UITokens.IVORY_MUTED)
	foot.add_child(cap)

	var b_save := Button.new()
	b_save.text = "  SAVE SOVEREIGN SETTINGS"
	b_save.icon = UITokens.icon("war_table")
	b_save.expand_icon = false
	b_save.custom_minimum_size = Vector2(275, 44)
	b_save.add_theme_stylebox_override("normal", UITokens.make_brass_primary_style())
	b_save.add_theme_font_override("font", UITokens.font_display())
	b_save.add_theme_font_size_override("font_size", 14)
	b_save.pressed.connect(func() -> void:
		GameSettings.save_settings()
		saved_and_closed.emit()
	)
	foot.add_child(b_save)

func _make_ruled_title(txt: String) -> HBoxContainer:
	var hb := HBoxContainer.new()
	hb.add_theme_constant_override("separation", 12)
	var l := Label.new()
	l.text = txt
	UITokens.style_display_label(l, 15, UITokens.BRASS_BRIGHT)
	hb.add_child(l)
	var line := ColorRect.new()
	line.color = UITokens.BRASS_MUTED
	line.custom_minimum_size = Vector2(0, 1)
	line.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	line.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	hb.add_child(line)
	return hb

func _make_option_card(title_text: String, sub_text: String, items: Array[String], initial_idx: int, on_select: Callable) -> PanelContainer:
	var card := PanelContainer.new()
	card.add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
	var hb := HBoxContainer.new()
	hb.add_theme_constant_override("separation", 12)
	card.add_child(hb)

	var vb := VBoxContainer.new()
	vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	vb.add_theme_constant_override("separation", 2)
	hb.add_child(vb)

	var t := Label.new()
	t.text = title_text
	UITokens.style_ui_label(t, 15, UITokens.IVORY)
	vb.add_child(t)

	if not sub_text.is_empty():
		var s := Label.new()
		s.text = sub_text
		UITokens.style_ui_label(s, 11, Color("#C8B79A"))
		vb.add_child(s)

	var opt := OptionButton.new()
	opt.custom_minimum_size = Vector2(198, 34)
	for it: String in items:
		opt.add_item(it)
	opt.selected = clampi(initial_idx, 0, maxi(0, items.size() - 1))
	opt.item_selected.connect(func(idx: int) -> void: on_select.call(idx))
	hb.add_child(opt)
	return card

func _make_toggle_card(title_text: String, sub_text: String, initial: bool, hint: String, on_change: Callable) -> PanelContainer:
	var card := PanelContainer.new()
	card.add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
	var hb := HBoxContainer.new()
	hb.add_theme_constant_override("separation", 12)
	card.add_child(hb)

	var vb := VBoxContainer.new()
	vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	vb.add_theme_constant_override("separation", 2)
	hb.add_child(vb)

	var t := Label.new()
	t.text = title_text
	UITokens.style_ui_label(t, 16, UITokens.IVORY)
	vb.add_child(t)

	if not sub_text.is_empty():
		var s := Label.new()
		s.text = sub_text
		UITokens.style_ui_label(s, 12, UITokens.IVORY_MUTED)
		vb.add_child(s)

	var tog := SovereignToggle.new()
	hb.add_child(tog)
	tog.set_state(initial)
	tog.state_toggled.connect(func(v: bool) -> void:
		on_change.call(v)
		_set_callout(hint)
	)
	return card

func _make_slider_row(icon_name: String, title_text: String, initial: float, on_change: Callable) -> HBoxContainer:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 14)

	var ic := TextureRect.new()
	ic.texture = UITokens.icon(icon_name)
	ic.custom_minimum_size = Vector2(26, 26)
	ic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	row.add_child(ic)

	var vb := VBoxContainer.new()
	vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	vb.add_theme_constant_override("separation", 5)
	row.add_child(vb)

	var lbl := Label.new()
	lbl.text = title_text
	UITokens.style_ui_label(lbl, 15, UITokens.IVORY)
	vb.add_child(lbl)

	var sl_hb := HBoxContainer.new()
	sl_hb.add_theme_constant_override("separation", 12)
	vb.add_child(sl_hb)

	var sl := HSlider.new()
	sl.min_value = 0.0
	sl.max_value = 1.0
	sl.step = 0.05
	sl.value = initial
	sl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sl_hb.add_child(sl)

	var pct := Label.new()
	pct.text = "%d%%" % int(roundf(initial * 100.0))
	pct.custom_minimum_size = Vector2(46, 0)
	pct.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	UITokens.style_mono_label(pct, 14, UITokens.IVORY)
	sl_hb.add_child(pct)

	sl.value_changed.connect(func(v: float) -> void:
		pct.text = "%d%%" % int(roundf(v * 100.0))
		on_change.call(v)
	)
	return row

func _set_callout(txt: String) -> void:
	if _lbl_callout != null:
		_lbl_callout.text = txt
