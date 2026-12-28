class_name SettingsScreen
extends VBoxContainer
## SettingsScreen — 2-Column Crafted Sovereign Settings matching settings.jpeg:
## Left: Display/Telemetry & Controls cards with Wax-Crimson/Brass SovereignToggles.
## Right: Audio Buses card with Hammered-Brass Sliders & live JetBrains Mono %.
## Bottom: Aged Vellum contextual callout strip + Hammered-Brass Save CTA.

signal saved_and_closed()

var _lbl_callout: Label
var _lbl_gpu_cap: Label = null
var _opt_upscaler: OptionButton = null
var _fps_refresh_timer: float = 0.0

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

	col_l.add_child(_make_ruled_title("ADAPTIVE GRAPHICS & DISPLAY"))
	col_l.add_child(_make_option_card(
		"Graphics Quality Preset", "Auto detects your GPU/CPU and adapts quality dynamically",
		["Auto (Adaptive)", "Low (Integrated GPU)", "Medium (Balanced)", "High (Dedicated GPU)", "Ultra (Sovereign)"],
		GameSettings.graphics_preset,
		"Graphics Preset · Preserves ACES lighting & PBR realism while scaling shadows, fog, SSAO, LOD & particles",
		func(idx: int) -> void:
			GameSettings.graphics_preset = idx
			GameSettings.apply_settings()
			_sync_upscaler_dropdown_to_active_profile()
			_set_callout("Graphics Quality set to %s · Active profile: %s" % [AdaptiveGraphics.TIER_NAMES[idx], AdaptiveGraphics.get_summary_badge()])
	))
	var up_card: PanelContainer = _make_option_card(
		"3D Resolution Upscaler", "Keeps 2D UI crisp at native resolution while accelerating 3D",
		["AMD FSR 2.2 (Temporal)", "AMD FSR 1.0 (Spatial)", "Bilinear Scaling", "Native 100% (Off)"],
		GameSettings.upscaler_mode,
		"Upscaler · AMD FSR 2.2 delivers crisp temporal anti-aliasing & major GPU savings on mid/low hardware",
		func(idx: int) -> void:
			GameSettings.upscaler_mode = idx
			GameSettings.apply_settings()
			_sync_upscaler_dropdown_to_active_profile()
			_set_callout("3D Upscaler updated · Active: %s" % AdaptiveGraphics.get_summary_badge())
	)
	_opt_upscaler = up_card.find_child("OptionSelect", true, false) as OptionButton
	col_l.add_child(up_card)
	_sync_upscaler_dropdown_to_active_profile()
	col_l.add_child(_make_toggle_card(
		"Adaptive Resolution Scaling (DRS)", "Smoothly scales 3D render scale to lock target FPS",
		GameSettings.adaptive_scaling_enabled,
		"Dynamic Resolution · Automatically adjusts 3D scale (55%-100%) with hysteresis to prevent frame drops",
		func(on: bool) -> void:
			GameSettings.adaptive_scaling_enabled = on
			GameSettings.apply_settings()
	))
	var fps_choices: Array[int] = [60, 30, 90, 120, 0]
	var fps_idx: int = fps_choices.find(GameSettings.target_fps)
	if fps_idx == -1:
		fps_idx = 0
	col_l.add_child(_make_option_card(
		"Display Mode", "Borderless Fullscreen avoids Windows taskbar clipping",
		["Borderless Fullscreen", "Windowed", "Exclusive Fullscreen"],
		0 if GameSettings.display_mode == 1 else (1 if GameSettings.display_mode == 0 else 2),
		"Display Mode · Borderless Fullscreen prevents taskbar clipping and enables instant Alt+Tab",
		func(idx: int) -> void:
			GameSettings.display_mode = 1 if idx == 0 else (0 if idx == 1 else 2)
			GameSettings.apply_settings()
			_set_callout("Display Mode updated · Fullscreen prevents taskbar overlap on the bottom dock")
	))
	col_l.add_child(_make_option_card(
		"Target Frame Rate", "Sets frame pacing target for Adaptive Resolution & limiter",
		["60 FPS (Recommended)", "30 FPS (Battery / Low-End)", "90 FPS", "120 FPS", "Uncapped"],
		fps_idx,
		"Target Frame Rate · Governs Dynamic Resolution budget & frame rate cap for smooth pacing",
		func(idx: int) -> void:
			GameSettings.target_fps = fps_choices[clampi(idx, 0, fps_choices.size() - 1)]
			GameSettings.apply_settings()
			_set_callout("Target FPS updated · Adaptive Governor now targets %s" % ("Uncapped" if GameSettings.target_fps == 0 else "%d FPS" % GameSettings.target_fps))
	))

	var sp := Control.new()
	sp.custom_minimum_size = Vector2(0, 6)
	col_l.add_child(sp)

	# RIGHT COLUMN: Audio Buses + Controls & Accessibility (Balanced 2-Column Height!)
	var col_r := VBoxContainer.new()
	col_r.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	col_r.add_theme_constant_override("separation", 12)
	cols.add_child(col_r)

	col_r.add_child(_make_ruled_title("AUDIO BUSES"))

	var aud_card := PanelContainer.new()
	aud_card.add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
	col_r.add_child(aud_card)

	var avb := VBoxContainer.new()
	avb.add_theme_constant_override("separation", 16)
	aud_card.add_child(avb)

	avb.add_child(_make_slider_row("audio", "Master Audio Bus", GameSettings.master_vol, func(v: float) -> void:
		GameSettings.master_vol = v
		GameSettings.apply_settings()
		GameSettings.save_settings()
		_set_callout("Master Bus · Soft-limited output governing all realm audio (%d%%)" % int(roundf(v * 100.0)))
	))
	avb.add_child(_make_slider_row("chronicle", "Music Bus (40 MP3 Tracks)", GameSettings.music_vol, func(v: float) -> void:
		GameSettings.music_vol = v
		GameSettings.apply_settings()
		GameSettings.save_settings()
		_set_callout("Music Bus · Adaptive 40-track medieval orchestral soundtrack (%d%%)" % int(roundf(v * 100.0)))
	))
	avb.add_child(_make_slider_row("host", "SFX Bus (Steel, Horns, Parley)", GameSettings.sfx_vol, func(v: float) -> void:
		GameSettings.sfx_vol = v
		GameSettings.apply_settings()
		GameSettings.save_settings()
		_set_callout("SFX Bus · Grounded steel clashes, war horns, hooves, and wax seals (%d%%)" % int(roundf(v * 100.0)))
	))

	col_r.add_child(_make_ruled_title("CONTROLS & SYSTEM"))
	col_r.add_child(_make_toggle_card(
		"VSync (Lock Frame Pacing)", "Eliminates screen tearing", GameSettings.vsync_enabled,
		"VSync · Synchronizes frame pacing to monitor refresh rate",
		func(on: bool) -> void:
			GameSettings.vsync_enabled = on
			GameSettings.apply_settings()
			GameSettings.save_settings()
	))
	col_r.add_child(_make_toggle_card(
		"Performance Telemetry Overlay", "FPS · Adaptive Tier · Draw Calls · Orphans", GameSettings.telemetry_enabled,
		"Telemetry · Displays live Vulkan FPS, active FSR resolution scale, draw calls (<1,500), and zero-orphan status",
		func(on: bool) -> void:
			GameSettings.telemetry_enabled = on
			GameSettings.save_settings()
			Events.telemetry_toggled.emit(on)
	))
	col_r.add_child(_make_toggle_card(
		"Accessibility: Toggle Crouch", "Off = Hold Ctrl", GameSettings.toggle_crouch,
		"Toggle Crouch · Press Ctrl once to kneel in Blackthorne Keep, or disable to hold",
		func(on: bool) -> void:
			GameSettings.toggle_crouch = on
			GameSettings.save_settings()
	))
	var sens_card := PanelContainer.new()
	sens_card.add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
	sens_card.mouse_entered.connect(func() -> void: _set_callout("Camera Sensitivity · Scales orbit & third-person look speed"))
	sens_card.add_child(_make_slider_row("atlas", "Camera Sensitivity", (GameSettings.camera_sensitivity - 0.5) / 1.5, func(v: float) -> void:
		GameSettings.camera_sensitivity = lerpf(0.5, 2.0, v)
		GameSettings.save_settings()
		_set_callout("Camera Sensitivity · Orbit & Keep look speed set to %.2fx" % GameSettings.camera_sensitivity)
	))
	col_r.add_child(sens_card)

	# BOTTOM AGED VELLUM CONTEXT CALLOUT BANNER (dynamically updates on hover, zero debug engine badge)
	var vellum := PanelContainer.new()
	vellum.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	add_child(vellum)

	var vhb := HBoxContainer.new()
	vhb.add_theme_constant_override("separation", 16)
	vellum.add_child(vhb)

	_lbl_callout = Label.new()
	_lbl_callout.text = "Hover or adjust any option above to preview its effect across the realm."
	_lbl_callout.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITokens.style_serif_label(_lbl_callout, 15, UITokens.INK_DARK)
	vhb.add_child(_lbl_callout)

	# FOOTER BAR: Profile Caption + Hammered-Brass Save CTA
	var foot := HBoxContainer.new()
	foot.add_theme_constant_override("separation", 14)
	add_child(foot)

	var cap := Label.new()
	cap.name = "GpuProfileCaption"
	cap.text = "Detected GPU: %s  ·  Active Profile: %s" % [AdaptiveGraphics.detected_gpu_name, AdaptiveGraphics.get_summary_badge()]
	cap.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITokens.style_ui_label(cap, 13, UITokens.IVORY_MUTED)
	foot.add_child(cap)
	_lbl_gpu_cap = cap

	var b_save := Button.new()
	b_save.text = "  SAVE SOVEREIGN SETTINGS"
	b_save.icon = UITokens.icon("war_table")
	b_save.expand_icon = false
	b_save.custom_minimum_size = Vector2(275, 44)
	UITokens.apply_gold_cta_style(b_save, true)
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

func _make_option_card(title_text: String, sub_text: String, items: Array[String], initial_idx: int, hint: String, on_select: Callable) -> PanelContainer:
	var card := PanelContainer.new()
	card.add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
	if not hint.is_empty():
		card.mouse_entered.connect(func() -> void: _set_callout(hint))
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
	opt.name = "OptionSelect"
	opt.custom_minimum_size = Vector2(198, 34)
	for it: String in items:
		opt.add_item(it)
	opt.selected = clampi(initial_idx, 0, maxi(0, items.size() - 1))
	opt.item_selected.connect(func(idx: int) -> void: on_select.call(idx))
	hb.add_child(opt)
	return card

func _sync_upscaler_dropdown_to_active_profile() -> void:
	if _opt_upscaler == null or not is_instance_valid(_opt_upscaler):
		return
	var active_idx: int = AdaptiveGraphics.UPSCALER_NAMES.find(AdaptiveGraphics.active_upscaler_label)
	if active_idx >= 0 and active_idx < _opt_upscaler.item_count:
		_opt_upscaler.selected = active_idx
		GameSettings.upscaler_mode = active_idx

func _process(delta: float) -> void:
	if not visible or _lbl_gpu_cap == null:
		return
	_fps_refresh_timer += delta
	if _fps_refresh_timer < 0.35:
		return
	_fps_refresh_timer = 0.0
	var fps: float = Performance.get_monitor(Performance.TIME_FPS)
	var vram_mb: float = float(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_VIDEO_MEM_USED)) / (1024.0 * 1024.0)
	_lbl_gpu_cap.text = "GPU: %s  ·  %s  ·  Live: %.0f FPS (%.1fms · %.0fMB VRAM)" % [
		AdaptiveGraphics.detected_gpu_name, AdaptiveGraphics.get_summary_badge(), fps, AdaptiveGraphics.ema_frame_ms, vram_mb
	]

func _make_toggle_card(title_text: String, sub_text: String, initial: bool, hint: String, on_change: Callable) -> PanelContainer:
	var card := PanelContainer.new()
	card.add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
	if not hint.is_empty():
		card.mouse_entered.connect(func() -> void: _set_callout(hint))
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
	if _lbl_gpu_cap != null:
		_lbl_gpu_cap.text = "Detected GPU: %s  ·  Active Profile: %s" % [AdaptiveGraphics.detected_gpu_name, AdaptiveGraphics.get_summary_badge()]
