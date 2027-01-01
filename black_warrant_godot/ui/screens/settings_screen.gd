class_name SettingsScreen
extends VBoxContainer
## SettingsScreen — 2-Column Crafted Sovereign Settings with bidirectional Preset/Upscaler/Shadows/VSync sync
## and a live FPS/VRAM preview footer.

signal saved_and_closed()

const SHADOW_LABELS: Array[String] = ["Low (1024px)", "Medium (2048px)", "High (4096px)"]
const VSYNC_LABELS: Array[String] = ["Enabled (Locked)", "Disabled (Uncapped)"]
const WATER_REFL_LABELS: Array[String] = ["Sky-Only", "Planar Low (0.35x)", "Planar High (0.50x)"]
const SOFT_SHADOW_LABELS: Array[String] = ["Low PCF", "Soft Medium (PCF)", "PCSS High", "PCSS Ultra"]
const AO_LABELS: Array[String] = ["Contact AO Only", "Contact + Half SSAO", "Contact + Full SSAO"]
const VOLUMETRIC_LABELS: Array[String] = ["Off", "Light Shafts", "Shafts + FogVolume"]
const MOTION_BLUR_LABELS: Array[String] = ["Off", "Subtle", "Cinematic"]
const COLOR_GRADE_LABELS: Array[String] = ["Northern Film", "High Contrast", "Neutral"]

var _lbl_callout: Label = null
var _lbl_gpu_cap: Label = null
var _opt_preset: OptionButton = null
var _opt_upscaler: OptionButton = null
var _opt_shadows: OptionButton = null
var _opt_vsync: OptionButton = null
var _opt_water_refl: OptionButton = null
var _opt_soft_shadows: OptionButton = null
var _opt_ao: OptionButton = null
var _opt_volumetric: OptionButton = null
var _opt_motion_blur: OptionButton = null
var _opt_color_grade: OptionButton = null
var _tog_drs: SovereignToggle = null
var _tog_telemetry: SovereignToggle = null
var _fps_refresh_timer: float = 0.0
var _syncing_ui: bool = false

func _ready() -> void:
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_theme_constant_override("separation", 14)

	var cols := HBoxContainer.new()
	cols.size_flags_vertical = Control.SIZE_EXPAND_FILL
	cols.add_theme_constant_override("separation", 24)
	add_child(cols)

	# LEFT COLUMN: Adaptive Graphics & Display
	var col_l := VBoxContainer.new()
	col_l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	col_l.add_theme_constant_override("separation", 10)
	cols.add_child(col_l)
	col_l.add_child(_make_ruled_title("ADAPTIVE GRAPHICS & DISPLAY"))

	var preset_card: PanelContainer = _make_option_card(
		"Graphics Quality Preset", "Auto detects your GPU/CPU and synchronizes all quality tiers",
		["Auto (Adaptive)", "Low (Integrated GPU)", "Medium (Balanced)", "High (Dedicated GPU)", "Ultra (Sovereign)"],
		GameSettings.graphics_preset,
		"Graphics Preset · Preserves ACES lighting & PBR realism while syncing upscaler, shadows, DRS & VSync",
		func(idx: int) -> void:
			if not _syncing_ui:
				apply_preset(idx)
	)
	_opt_preset = preset_card.get_meta(&"option_select") as OptionButton
	col_l.add_child(preset_card)

	var up_card: PanelContainer = _make_option_card(
		"3D Resolution Upscaler", "Keeps 2D UI crisp at native resolution while accelerating 3D",
		["AMD FSR 2.2 (Temporal)", "AMD FSR 1.0 (Spatial)", "Bilinear Scaling", "Native 100% (Off)"],
		GameSettings.upscaler_mode,
		"Upscaler · AMD FSR delivers crisp reconstruction & major GPU savings on mid/low hardware",
		func(idx: int) -> void:
			if _syncing_ui:
				return
			GameSettings.upscaler_mode = clampi(idx, 0, 3)
			GameSettings.apply_settings()
			if Events != null:
				Events.settings_changed.emit()
			sync_controls_from_settings(false)
			_set_callout("3D Upscaler updated · Active: %s" % AdaptiveGraphics.get_summary_badge())
	)
	_opt_upscaler = up_card.get_meta(&"option_select") as OptionButton
	col_l.add_child(up_card)

	var sh_card: PanelContainer = _make_option_card(
		"Shadow Quality", "Controls directional shadow atlas resolution & soft filter tier",
		SHADOW_LABELS, clampi(GameSettings.shadow_quality, 0, 2),
		"Shadow Quality · Adjusts directional shadow atlas (1024px–4096px) while preserving grounded realism",
		func(idx: int) -> void:
			if _syncing_ui:
				return
			GameSettings.shadow_quality = clampi(idx, 0, 2)
			GameSettings.apply_settings()
			if Events != null:
				Events.settings_changed.emit()
			sync_controls_from_settings(false)
			_set_callout("Shadow Quality set to %s" % SHADOW_LABELS[GameSettings.shadow_quality])
	)
	_opt_shadows = sh_card.get_meta(&"option_select") as OptionButton
	col_l.add_child(sh_card)

	var drs_card: PanelContainer = _make_toggle_card(
		"Adaptive Resolution Scaling (DRS)", "Smoothly scales 3D render scale to lock target FPS",
		GameSettings.adaptive_scaling_enabled,
		"Dynamic Resolution · Automatically adjusts 3D scale (55%-100%) with hysteresis to prevent frame drops",
		func(on: bool) -> void:
			if _syncing_ui:
				return
			GameSettings.adaptive_scaling_enabled = on
			GameSettings.apply_settings()
			if Events != null:
				Events.settings_changed.emit()
			_refresh_footer_fps_preview()
	)
	_tog_drs = drs_card.get_meta(&"toggle_ctrl") as SovereignToggle
	col_l.add_child(drs_card)

	var fps_choices: Array[int] = [60, 30, 90, 120, 0]
	var fps_idx: int = maxi(0, fps_choices.find(GameSettings.target_fps))
	col_l.add_child(_make_option_card(
		"Display Mode", "Borderless Fullscreen avoids Windows taskbar clipping",
		["Borderless Fullscreen", "Windowed", "Exclusive Fullscreen"],
		0 if GameSettings.display_mode == 1 else (1 if GameSettings.display_mode == 0 else 2),
		"Display Mode · Borderless Fullscreen prevents taskbar clipping and enables instant Alt+Tab",
		func(idx: int) -> void:
			if _syncing_ui:
				return
			GameSettings.display_mode = 1 if idx == 0 else (0 if idx == 1 else 2)
			GameSettings.apply_settings()
			_set_callout("Display Mode updated · Fullscreen prevents taskbar overlap on the bottom dock")
	))
	col_l.add_child(_make_option_card(
		"Target Frame Rate", "Sets frame pacing target for Adaptive Resolution & limiter",
		["60 FPS (Recommended)", "30 FPS (Battery / Low-End)", "90 FPS", "120 FPS", "Uncapped"], fps_idx,
		"Target Frame Rate · Governs Dynamic Resolution budget & frame rate cap for smooth pacing",
		func(idx: int) -> void:
			if _syncing_ui:
				return
			GameSettings.target_fps = fps_choices[clampi(idx, 0, fps_choices.size() - 1)]
			GameSettings.apply_settings()
			_set_callout("Target FPS updated · Adaptive Governor now targets %s" % ("Uncapped" if GameSettings.target_fps == 0 else "%d FPS" % GameSettings.target_fps))
	))

	# RIGHT COLUMN: Audio Buses + Controls & System
	var col_r := VBoxContainer.new()
	col_r.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	col_r.add_theme_constant_override("separation", 10)
	cols.add_child(col_r)
	col_r.add_child(_make_ruled_title("AUDIO BUSES"))

	var aud_card := PanelContainer.new()
	aud_card.add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
	col_r.add_child(aud_card)
	var avb := VBoxContainer.new()
	avb.add_theme_constant_override("separation", 12)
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
	var vsync_card: PanelContainer = _make_option_card(
		"VSync (Frame Pacing)", "Synchronizes presentation with display refresh or runs uncapped",
		VSYNC_LABELS, 0 if GameSettings.vsync_enabled else 1,
		"VSync · Locks frame pacing to monitor refresh rate or uncapped for max framerate",
		func(idx: int) -> void:
			if _syncing_ui:
				return
			GameSettings.vsync_enabled = (idx == 0)
			GameSettings.apply_settings()
			GameSettings.save_settings()
			if Events != null:
				Events.settings_changed.emit()
			_set_callout("VSync set to %s" % VSYNC_LABELS[idx])
	)
	_opt_vsync = vsync_card.get_meta(&"option_select") as OptionButton
	col_r.add_child(vsync_card)

	var tel_card: PanelContainer = _make_toggle_card(
		"Performance Telemetry Overlay [F3]", "FPS · ms · p95 · VRAM · DC · Scale · Rigs · VAT",
		TelemetryOverlay.get_telemetry_setting(),
		"Telemetry · Displays live Vulkan FPS, p95 frame time, VRAM, draw calls, render scale, rigs & VAT troops",
		func(on: bool) -> void:
			if _syncing_ui:
				return
			TelemetryOverlay.set_telemetry_setting(on)
			GameSettings.save_settings()
			if Events != null:
				Events.telemetry_toggled.emit(on)
	)
	_tog_telemetry = tel_card.get_meta(&"toggle_ctrl") as SovereignToggle
	col_r.add_child(tel_card)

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

	add_child(_make_ruled_title("ATMOSPHERIC & CINEMATIC RENDERING (12-PILLAR SUITE)"))
	var p_grid := GridContainer.new()
	p_grid.columns = 2
	p_grid.add_theme_constant_override("h_separation", 24)
	p_grid.add_theme_constant_override("v_separation", 8)
	add_child(p_grid)
	_opt_water_refl = _add_pillar_opt(p_grid, "Water Reflections", "Mirror reflection quality on rivers & seas", WATER_REFL_LABELS, GameSettings.water_reflections, "water_reflections", "Water Reflections · Planar mirror reflections on rivers and fjords")
	_opt_soft_shadows = _add_pillar_opt(p_grid, "Soft Shadows", "Penumbra softness on exterior sun & braziers", SOFT_SHADOW_LABELS, GameSettings.soft_shadow_mode, "soft_shadow_mode", "Soft Shadows · Tuned PCF/PCSS penumbra softness")
	_opt_ao = _add_pillar_opt(p_grid, "Ambient Occlusion", "Analytic contact AO always stays enabled", AO_LABELS, GameSettings.ao_mode, "ao_mode", "Ambient Occlusion · Contact AO stays on across all tiers")
	_opt_volumetric = _add_pillar_opt(p_grid, "Volumetric Light", "Gothic sunbeams, lantern cones & haze", VOLUMETRIC_LABELS, GameSettings.volumetric_mode, "volumetric_mode", "Volumetric Light · Window god-rays and hearth cones")
	_opt_motion_blur = _add_pillar_opt(p_grid, "Motion Blur", "Subtle radial gallop & melee swing trails", MOTION_BLUR_LABELS, GameSettings.motion_blur_mode, "motion_blur_mode", "Motion Blur · Center reticle stays razor sharp")
	_opt_color_grade = _add_pillar_opt(p_grid, "Color Grade", "3D Filmic LUT mood preset", COLOR_GRADE_LABELS, GameSettings.color_grade_preset, "color_grade_preset", "Color Grade · Northern Film, High Contrast, or Neutral")

	var vellum := PanelContainer.new()
	vellum.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	add_child(vellum)
	_lbl_callout = Label.new()
	_lbl_callout.text = "Hover or adjust any option above to preview its effect across the realm."
	_lbl_callout.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITokens.style_serif_label(_lbl_callout, 15, UITokens.INK_DARK)
	vellum.add_child(_lbl_callout)

	var foot := HBoxContainer.new()
	foot.add_theme_constant_override("separation", 14)
	add_child(foot)
	_lbl_gpu_cap = Label.new()
	_lbl_gpu_cap.name = "GpuProfileCaption"
	_lbl_gpu_cap.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITokens.style_mono_label(_lbl_gpu_cap, 12, Color("#E8D9B8"))
	foot.add_child(_lbl_gpu_cap)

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

	if Events != null:
		if not Events.settings_changed.is_connected(_on_external_settings_changed):
			Events.settings_changed.connect(_on_external_settings_changed)
		if not Events.telemetry_toggled.is_connected(_on_external_telemetry_toggled):
			Events.telemetry_toggled.connect(_on_external_telemetry_toggled)

	sync_controls_from_settings(true)
	_refresh_footer_fps_preview()

func _exit_tree() -> void:
	if Events != null:
		if Events.settings_changed.is_connected(_on_external_settings_changed):
			Events.settings_changed.disconnect(_on_external_settings_changed)
		if Events.telemetry_toggled.is_connected(_on_external_telemetry_toggled):
			Events.telemetry_toggled.disconnect(_on_external_telemetry_toggled)

static func _game_settings_has_apply_preset() -> bool:
	var gs_script: GDScript = GameSettings
	for m: Dictionary in gs_script.get_script_method_list():
		if str(m.get("name", "")) == "apply_preset":
			return true
	return false

func apply_preset(preset_idx: int) -> void:
	## Synchronizes Preset, Upscaler, Shadows, DRS & VSync bidirectionally between GameSettings and all UI dropdowns.
	var clamped: int = clampi(preset_idx, 0, 4)
	if _game_settings_has_apply_preset():
		var gs_script: GDScript = GameSettings
		gs_script.call("apply_preset", clamped)
	else:
		GameSettings.graphics_preset = clamped
		var eff_tier: int = AdaptiveGraphics.detected_tier if clamped == 0 else clamped
		var prof: Dictionary = AdaptiveGraphics.get_profile_for_tier(eff_tier)
		GameSettings.upscaler_mode = clampi(int(prof.get("default_upscaler", 1)), 0, 3)
		GameSettings.shadow_quality = clampi(int(prof.get("shadow_tier", 1)), 0, 2)
		GameSettings.adaptive_scaling_enabled = (clamped != 4)
		GameSettings.vsync_enabled = (clamped != 1)
		GameSettings.apply_settings()
	if Events != null:
		Events.settings_changed.emit()
	sync_controls_from_settings(false)
	_set_callout("Graphics Quality set to %s · Active profile: %s" % [AdaptiveGraphics.TIER_NAMES[clamped], AdaptiveGraphics.get_summary_badge()])

func sync_controls_from_settings(align_runtime_profile: bool = false) -> void:
	_syncing_ui = true
	if align_runtime_profile:
		var eff_tier: int = AdaptiveGraphics.detected_tier if GameSettings.graphics_preset == 0 else GameSettings.graphics_preset
		var prof: Dictionary = AdaptiveGraphics.get_profile_for_tier(eff_tier)
		if GameSettings.graphics_preset == 0:
			GameSettings.shadow_quality = clampi(int(prof.get("shadow_tier", 1)), 0, 2)
			var resolved_up: int = clampi(int(prof.get("default_upscaler", 1)), 0, 3)
			if AdaptiveGraphics.active_instance != null and is_instance_valid(AdaptiveGraphics.active_instance):
				var active_up: int = AdaptiveGraphics.UPSCALER_NAMES.find(AdaptiveGraphics.active_upscaler_label)
				if active_up >= 0 and active_up <= 3:
					resolved_up = active_up
			GameSettings.upscaler_mode = resolved_up
		elif AdaptiveGraphics.active_instance != null and is_instance_valid(AdaptiveGraphics.active_instance) and GameSettings.upscaler_mode == 0:
			var active_up2: int = AdaptiveGraphics.UPSCALER_NAMES.find(AdaptiveGraphics.active_upscaler_label)
			if active_up2 >= 0 and active_up2 <= 3:
				GameSettings.upscaler_mode = active_up2
	if _opt_preset != null and is_instance_valid(_opt_preset):
		_opt_preset.selected = clampi(GameSettings.graphics_preset, 0, _opt_preset.item_count - 1)
	if _opt_upscaler != null and is_instance_valid(_opt_upscaler):
		_opt_upscaler.selected = clampi(GameSettings.upscaler_mode, 0, _opt_upscaler.item_count - 1)
	if _opt_shadows != null and is_instance_valid(_opt_shadows):
		_opt_shadows.selected = clampi(GameSettings.shadow_quality, 0, _opt_shadows.item_count - 1)
	if _opt_vsync != null and is_instance_valid(_opt_vsync):
		_opt_vsync.selected = 0 if GameSettings.vsync_enabled else 1
	if _opt_water_refl != null and is_instance_valid(_opt_water_refl):
		_opt_water_refl.selected = clampi(GameSettings.water_reflections, 0, _opt_water_refl.item_count - 1)
	if _opt_soft_shadows != null and is_instance_valid(_opt_soft_shadows):
		_opt_soft_shadows.selected = clampi(GameSettings.soft_shadow_mode, 0, _opt_soft_shadows.item_count - 1)
	if _opt_ao != null and is_instance_valid(_opt_ao):
		_opt_ao.selected = clampi(GameSettings.ao_mode, 0, _opt_ao.item_count - 1)
	if _opt_volumetric != null and is_instance_valid(_opt_volumetric):
		_opt_volumetric.selected = clampi(GameSettings.volumetric_mode, 0, _opt_volumetric.item_count - 1)
	if _opt_motion_blur != null and is_instance_valid(_opt_motion_blur):
		_opt_motion_blur.selected = clampi(GameSettings.motion_blur_mode, 0, _opt_motion_blur.item_count - 1)
	if _opt_color_grade != null and is_instance_valid(_opt_color_grade):
		_opt_color_grade.selected = clampi(GameSettings.color_grade_preset, 0, _opt_color_grade.item_count - 1)
	if _tog_drs != null and is_instance_valid(_tog_drs):
		_tog_drs.set_state(GameSettings.adaptive_scaling_enabled)
	if _tog_telemetry != null and is_instance_valid(_tog_telemetry):
		_tog_telemetry.set_state(TelemetryOverlay.get_telemetry_setting())
	_syncing_ui = false
	_refresh_footer_fps_preview()

func _on_external_settings_changed() -> void:
	if not _syncing_ui:
		sync_controls_from_settings(false)

func _on_external_telemetry_toggled(enabled: bool) -> void:
	if _tog_telemetry != null and is_instance_valid(_tog_telemetry) and not _syncing_ui:
		_syncing_ui = true
		_tog_telemetry.set_state(enabled)
		_syncing_ui = false

func get_dropdown_states() -> Dictionary:
	return {
		"preset": _opt_preset.selected if _opt_preset != null else -1,
		"upscaler": _opt_upscaler.selected if _opt_upscaler != null else -1,
		"shadows": _opt_shadows.selected if _opt_shadows != null else -1,
		"vsync": _opt_vsync.selected if _opt_vsync != null else -1,
		"water_reflections": _opt_water_refl.selected if _opt_water_refl != null else -1,
		"soft_shadows": _opt_soft_shadows.selected if _opt_soft_shadows != null else -1,
		"ambient_occlusion": _opt_ao.selected if _opt_ao != null else -1,
		"volumetric_light": _opt_volumetric.selected if _opt_volumetric != null else -1,
		"motion_blur": _opt_motion_blur.selected if _opt_motion_blur != null else -1,
		"color_grade": _opt_color_grade.selected if _opt_color_grade != null else -1,
		"drs": _tog_drs.button_pressed if _tog_drs != null else false,
		"telemetry": _tog_telemetry.button_pressed if _tog_telemetry != null else false
	}

func _add_pillar_opt(parent: GridContainer, title_text: String, sub_text: String, labels: Array[String], cur_val: int, prop_name: String, hint: String) -> OptionButton:
	var max_idx: int = maxi(0, labels.size() - 1)
	var card: PanelContainer = _make_option_card(title_text, sub_text, labels, clampi(cur_val, 0, max_idx), hint, func(idx: int) -> void:
		if _syncing_ui:
			return
		var clamped: int = clampi(idx, 0, max_idx)
		match prop_name:
			"water_reflections": GameSettings.water_reflections = clamped
			"soft_shadow_mode": GameSettings.soft_shadow_mode = clamped
			"ao_mode": GameSettings.ao_mode = clamped
			"volumetric_mode": GameSettings.volumetric_mode = clamped
			"motion_blur_mode": GameSettings.motion_blur_mode = clamped
			"color_grade_preset": GameSettings.color_grade_preset = clamped
		GameSettings.apply_settings()
		GameSettings.save_settings()
		if Events != null:
			Events.settings_changed.emit()
		sync_controls_from_settings(false)
		_set_callout("%s set to %s" % [title_text, labels[clamped]])
	)
	card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	parent.add_child(card)
	return card.get_meta(&"option_select") as OptionButton

func get_footer_preview_text() -> String:
	return _lbl_gpu_cap.text if _lbl_gpu_cap != null else ""

func _refresh_footer_fps_preview() -> void:
	if _lbl_gpu_cap == null:
		return
	var fps: float = Performance.get_monitor(Performance.TIME_FPS)
	var vram_mb: float = float(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_VIDEO_MEM_USED)) / (1024.0 * 1024.0)
	_lbl_gpu_cap.text = "GPU: %s · %s · Live: %.0f FPS (%.1fms · %.0fMB VRAM)" % [
		AdaptiveGraphics.detected_gpu_name, AdaptiveGraphics.get_summary_badge(), fps, AdaptiveGraphics.ema_frame_ms, vram_mb
	]

func _process(delta: float) -> void:
	if not visible or _lbl_gpu_cap == null:
		return
	_fps_refresh_timer += delta
	if _fps_refresh_timer < 0.25:
		return
	_fps_refresh_timer = 0.0
	_refresh_footer_fps_preview()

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
		UITokens.style_ui_label(s, 11, Color("#D6C7AC"))
		vb.add_child(s)
	var opt := OptionButton.new()
	opt.name = "OptionSelect"
	opt.custom_minimum_size = Vector2(198, 34)
	for it: String in items:
		opt.add_item(it)
	opt.selected = clampi(initial_idx, 0, maxi(0, items.size() - 1))
	opt.item_selected.connect(func(idx: int) -> void: on_select.call(idx))
	hb.add_child(opt)
	card.set_meta(&"option_select", opt)
	return card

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
	UITokens.style_ui_label(t, 15, UITokens.IVORY)
	vb.add_child(t)
	if not sub_text.is_empty():
		var s := Label.new()
		s.text = sub_text
		UITokens.style_ui_label(s, 11, Color("#D6C7AC"))
		vb.add_child(s)
	var tog := SovereignToggle.new()
	hb.add_child(tog)
	tog.set_state(initial)
	tog.state_toggled.connect(func(v: bool) -> void:
		on_change.call(v)
		_set_callout(hint)
	)
	card.set_meta(&"toggle_ctrl", tog)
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
	vb.add_theme_constant_override("separation", 4)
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
	_refresh_footer_fps_preview()
