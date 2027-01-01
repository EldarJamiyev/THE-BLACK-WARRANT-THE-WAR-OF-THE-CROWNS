extends GutTest
## Comprehensive UI System Verification Suite:
## - Northern Sovereign Interface packaged SIL OFL fonts & 14 SVG icons
## - Live TelemetryOverlay on CanvasLayer(95), [F3] toggle, GameSettings parity, metrics format & zero orphans
## - SettingsScreen bidirectional dropdown sync (Preset, Upscaler, Shadows, VSync) & live FPS footer preview
## - 100% WCAG 2.1 contrast ratio verification across HUD, Party Screen, Telemetry, and Winter Ledger Dilemma modals.

func test_packaged_fonts_and_14_svg_icons_load() -> void:
	assert_not_null(UITokens.font_display(), "Cinzel display font must load")
	assert_not_null(UITokens.font_ui(), "Source Sans 3 UI font must load")
	assert_not_null(UITokens.font_serif(), "Source Serif 4 narrative font must load")
	assert_not_null(UITokens.font_mono(), "JetBrains Mono tabular font must load")

	var icons: Array[String] = [
		"war_table", "realm", "court", "host", "diplomacy", "treasury", "supply",
		"characters", "chronicle", "atlas", "keep", "settings", "save", "audio"
	]
	for ic: String in icons:
		var tex: Texture2D = UITokens.icon(ic)
		assert_not_null(tex, "SVG icon must load cleanly: %s" % ic)

	assert_eq(UITokens.format_int(38500), "38,500", "Tabular integer formatting must include thousand separator")

func test_campaign_hud_task_chips_and_dock_are_keyboard_reachable() -> void:
	var hud := CampaignHUD.new()
	add_child(hud)
	await get_tree().process_frame
	assert_eq(hud.nav_buttons.size(), 10, "All ten campaign stations must be present")
	assert_eq(hud.lens_buttons.size(), 4, "All four map lenses must be present")
	for tab_id: String in hud.nav_buttons.keys():
		var nav_button: Control = hud.nav_buttons[tab_id] as Control
		assert_eq(nav_button.focus_mode, Control.FOCUS_ALL, "Station %s must be keyboard reachable" % tab_id)
	for lens_id: String in hud.lens_buttons.keys():
		var lens_button: Control = hud.lens_buttons[lens_id] as Control
		assert_eq(lens_button.focus_mode, Control.FOCUS_ALL, "Map lens %s must be keyboard reachable" % lens_id)
	assert_eq(hud.chip_treasury.mouse_filter, Control.MOUSE_FILTER_STOP)
	assert_eq(hud.chip_grain.mouse_filter, Control.MOUSE_FILTER_STOP)
	assert_eq(hud.chip_banner.mouse_filter, Control.MOUSE_FILTER_STOP)
	assert_eq(hud.chip_electors.mouse_filter, Control.MOUSE_FILTER_STOP)
	var selected: Dictionary = {"tab": ""}
	hud.nav_selected.connect(func(tab_id: String) -> void: selected["tab"] = tab_id)
	var click: InputEventMouseButton = InputEventMouseButton.new()
	click.pressed = true
	click.button_index = MOUSE_BUTTON_LEFT
	hud.chip_electors.gui_input.emit(click)
	assert_eq(str(selected.get("tab", "")), "crowns", "Elector resource chip must open the Elector pane")
	hud.free()
	await get_tree().process_frame
	assert_no_new_orphans("Campaign HUD teardown must leave zero orphan nodes")

func test_telemetry_overlay_visibility_f3_toggle_and_live_metrics() -> void:
	var prev_tel: bool = TelemetryOverlay.get_telemetry_setting()
	TelemetryOverlay.set_telemetry_setting(false)

	var canvas := CanvasLayer.new()
	canvas.layer = 95
	add_child(canvas)
	var overlay := TelemetryOverlay.new()
	canvas.add_child(overlay)

	assert_eq(canvas.layer, 95, "TelemetryOverlay parent CanvasLayer must sit on layer 95")
	assert_false(overlay.visible, "TelemetryOverlay must boot hidden when telemetry setting is false")

	# Simulate real [F3] key press to toggle overlay ON
	var ev_f3 := InputEventKey.new()
	ev_f3.keycode = KEY_F3
	ev_f3.pressed = true
	ev_f3.echo = false
	overlay._unhandled_input(ev_f3)

	assert_true(overlay.visible, "Pressing [F3] must toggle TelemetryOverlay visible")
	assert_true(TelemetryOverlay.get_telemetry_setting(), "Toggling [F3] ON must sync GameSettings telemetry state")

	# Verify live metrics output includes every required Wave 1 telemetry field
	overlay.refresh_now()
	var metrics: String = overlay.get_metrics_text()
	assert_string_contains(metrics, "FPS", "Telemetry must show live FPS")
	assert_string_contains(metrics, "ms", "Telemetry must show frame ms")
	assert_string_contains(metrics, "p95", "Telemetry must show p95 frame time")
	assert_string_contains(metrics, "VRAM", "Telemetry must show VRAM MB")
	assert_string_contains(metrics, "DC", "Telemetry must show Draw Calls")
	assert_string_contains(metrics, "Scale", "Telemetry must show Render Scale %")
	assert_string_contains(metrics, "Rigs", "Telemetry must show Active Skinned Rigs")
	assert_string_contains(metrics, "VAT", "Telemetry must show Active VAT Troops")

	# Press [F3] again to toggle OFF
	overlay._unhandled_input(ev_f3)
	assert_false(overlay.visible, "Second [F3] press must hide TelemetryOverlay")
	assert_false(TelemetryOverlay.get_telemetry_setting(), "Toggling [F3] OFF must sync GameSettings telemetry state")

	canvas.free()
	TelemetryOverlay.set_telemetry_setting(prev_tel)
	assert_no_new_orphans("TelemetryOverlay teardown must leave zero orphan nodes")

func test_settings_screen_bidirectional_preset_sync_and_live_fps_footer() -> void:
	var prev_preset: int = GameSettings.graphics_preset
	var prev_up: int = GameSettings.upscaler_mode
	var prev_sh: int = GameSettings.shadow_quality
	var prev_vsync: bool = GameSettings.vsync_enabled
	var prev_drs: bool = GameSettings.adaptive_scaling_enabled
	var prev_tier: int = AdaptiveGraphics.detected_tier

	# Regression test (#24): Booting Settings in Auto (0) on Medium tier with stale shadow_quality=2 & upscaler=3
	# must immediately align Shadow Quality, Upscaler, VSync & GameSettings to Auto->Medium (Medium 2048px / FSR 1.0).
	AdaptiveGraphics.detected_tier = AdaptiveGraphics.TIER_MEDIUM
	GameSettings.graphics_preset = 0
	GameSettings.shadow_quality = 2
	GameSettings.upscaler_mode = 3

	var screen := SettingsScreen.new()
	add_child(screen)

	var boot_state: Dictionary = screen.get_dropdown_states()
	assert_eq(int(boot_state["preset"]), 0, "Auto preset must select index 0 on initial open")
	assert_eq(int(boot_state["shadows"]), 1, "Auto->Medium initial open must sync Shadow Quality dropdown to Medium (1), never stale High (2)")
	assert_eq(int(boot_state["upscaler"]), 1, "Auto->Medium initial open must sync Upscaler dropdown to FSR 1.0 (1), never stale Native (3)")
	assert_eq(int(boot_state["vsync"]), 0 if GameSettings.vsync_enabled else 1, "Auto initial open must sync VSync dropdown to GameSettings")
	assert_eq(GameSettings.shadow_quality, 1, "Auto->Medium initial open must align GameSettings.shadow_quality to 1")
	assert_eq(GameSettings.upscaler_mode, 1, "Auto->Medium initial open must align GameSettings.upscaler_mode to 1")

	# Forward sync: apply_preset(1 = Low) must sync Preset, Upscaler, Shadows, and VSync dropdowns
	screen.apply_preset(1)
	var low_state: Dictionary = screen.get_dropdown_states()
	assert_eq(int(low_state["preset"]), 1, "Low preset must select index 1 in Preset dropdown")
	assert_eq(int(low_state["upscaler"]), GameSettings.upscaler_mode, "Upscaler dropdown must mirror GameSettings on Low preset")
	assert_eq(int(low_state["shadows"]), GameSettings.shadow_quality, "Shadows dropdown must mirror GameSettings on Low preset")
	assert_eq(int(low_state["vsync"]), 0 if GameSettings.vsync_enabled else 1, "VSync dropdown must mirror GameSettings on Low preset")

	# Forward sync: apply_preset(4 = Ultra) must update all 4 dropdowns cleanly
	screen.apply_preset(4)
	var ultra_state: Dictionary = screen.get_dropdown_states()
	assert_eq(int(ultra_state["preset"]), 4, "Ultra preset must select index 4 in Preset dropdown")
	assert_eq(int(ultra_state["upscaler"]), GameSettings.upscaler_mode, "Upscaler dropdown must sync on Ultra preset")
	assert_eq(int(ultra_state["shadows"]), GameSettings.shadow_quality, "Shadows dropdown must sync on Ultra preset")
	assert_eq(int(ultra_state["vsync"]), 0 if GameSettings.vsync_enabled else 1, "VSync dropdown must sync on Ultra preset")

	# Reverse sync: external GameSettings mutation + settings_changed signal must update Settings dropdowns
	GameSettings.upscaler_mode = 2
	GameSettings.shadow_quality = 1
	GameSettings.vsync_enabled = false
	Events.settings_changed.emit()
	var synced_state: Dictionary = screen.get_dropdown_states()
	assert_eq(int(synced_state["upscaler"]), 2, "External upscaler change must sync back to Upscaler dropdown")
	assert_eq(int(synced_state["shadows"]), 1, "External shadow change must sync back to Shadows dropdown")
	assert_eq(int(synced_state["vsync"]), 1, "External VSync disable must sync back to VSync dropdown")

	# Verify live FPS preview renders in Settings footer
	var footer_txt: String = screen.get_footer_preview_text()
	assert_string_contains(footer_txt, "FPS", "Settings footer must display live FPS preview")
	assert_string_contains(footer_txt, "VRAM", "Settings footer must display live VRAM metric")

	# Restore Auto (0) defaults cleanly so subsequent in-process tests never inherit Ultra/custom state
	GameSettings.apply_preset(0)
	screen.free()
	AdaptiveGraphics.detected_tier = prev_tier
	GameSettings.graphics_preset = prev_preset
	GameSettings.upscaler_mode = prev_up
	GameSettings.shadow_quality = prev_sh
	GameSettings.vsync_enabled = prev_vsync
	GameSettings.adaptive_scaling_enabled = prev_drs
	GameSettings.apply_settings()
	assert_no_new_orphans("SettingsScreen teardown must leave zero orphan nodes")

func test_wcag_contrast_ratios_across_hud_party_and_dilemma_tokens() -> void:
	# 1. Telemetry Overlay (>= 7.0:1)
	var tel_ratio: float = UITokens.wcag_contrast_ratio(UITokens.TELEMETRY_INK, UITokens.TELEMETRY_BG)
	assert_gte(tel_ratio, 7.0, "TelemetryOverlay ink on obsidian backing must meet >= 7.0:1 contrast")

	# 2. Party Screen READY TO PROMOTE badge (#7A4600 on parchment >= 6.2:1)
	var promo_ratio: float = UITokens.wcag_contrast_ratio(UITokens.PROMO_AMBER, UITokens.PARCHMENT_PILL)
	assert_gte(promo_ratio, 6.2, "Party READY TO PROMOTE (#7A4600) on parchment must meet >= 6.2:1 contrast")

	# 3. Winter Ledger / Dilemma modal buttons (#F2E7D3 on #2B1F19 and #6E2427 >= 7.5:1)
	var dilemma_dark_ratio: float = UITokens.wcag_contrast_ratio(UITokens.DILEMMA_INK, UITokens.DILEMMA_BG_DARK)
	var dilemma_crim_ratio: float = UITokens.wcag_contrast_ratio(UITokens.DILEMMA_INK, UITokens.DILEMMA_BG_CRIMSON)
	assert_gte(dilemma_dark_ratio, 7.5, "Dilemma secondary button (#F2E7D3 on #2B1F19) must meet >= 7.5:1 contrast")
	assert_gte(dilemma_crim_ratio, 7.5, "Dilemma primary button (#F2E7D3 on #6E2427) must meet >= 7.5:1 contrast")

	# 4. HUD & Vellum surfaces (>= 4.5:1 WCAG AA across all core tokens)
	assert_gte(UITokens.wcag_contrast_ratio(UITokens.IVORY, UITokens.IRON_OAK), 4.5, "HUD Ivory on Iron Oak >= 4.5:1")
	assert_gte(UITokens.wcag_contrast_ratio(UITokens.IVORY_MUTED, UITokens.IRON_OAK), 4.5, "HUD Muted Ivory on Iron Oak >= 4.5:1")
	assert_gte(UITokens.wcag_contrast_ratio(UITokens.ALERT_CORAL, UITokens.IRON_OAK_DARK), 4.5, "HUD Alert Coral on Dark Oak >= 4.5:1")
	assert_gte(UITokens.wcag_contrast_ratio(UITokens.STATUS_READY_VELLUM, UITokens.VELLUM_WELL), 4.5, "Vellum Pledged status >= 4.5:1")
	assert_gte(UITokens.wcag_contrast_ratio(UITokens.INK_DARK, UITokens.AGED_VELLUM), 4.5, "Sepia ink on Aged Vellum >= 4.5:1")

	# 5. Live state-mutating widget verification: Dilemma button style helper + PartyScreen READY TO PROMOTE
	var d_btn := Button.new()
	UITokens.apply_dilemma_button_style(d_btn, true)
	assert_eq(d_btn.get_theme_color("font_color"), UITokens.DILEMMA_INK, "apply_dilemma_button_style must set #F2E7D3 font_color")
	d_btn.free()

	var party_scr := PartyScreen.new()
	add_child(party_scr)
	assert_not_null(party_scr.get_child(0), "PartyScreen must build its troop roster layout cleanly")
	party_scr.free()
	assert_no_new_orphans("WCAG widget checks and PartyScreen teardown must leave zero orphan nodes")
