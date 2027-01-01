class_name CampaignHUD
extends Control
## CampaignHUD — The Northern Sovereign War Table (68px Top Command Bar, 80px Left Vertical Rail,
## Bottom-Right Map Lens Dock — faithful to northern-sovereign-godot-hud-v1.jpg, 85%+ open 3D world).

signal nav_selected(tab_id: String)
signal lens_selected(lens_id: String)
signal focus_home_requested()
signal bookmark_requested(settlement_id: String)
signal save_requested()

const BRAND_LINE: String = TitleScreen.OFFICIAL_SHORTCUT + " · THE WAR TABLE"

var chip_treasury: ResourceChip
var chip_grain: ResourceChip
var chip_banner: ResourceChip
var chip_electors: ResourceChip
var lbl_date: Label
var lbl_track: Label
var lbl_travel_status: Label
var _travel_badge: PanelContainer
var btn_mute: Button
var speed_buttons: Array[Button] = []
var nav_buttons: Dictionary = {}
var lens_buttons: Dictionary = {}
var active_lens: String = "terrain"
var _lens_ids: Array[String] = ["terrain", "political", "parchment", "winter"]

func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	_build_top_bar()
	_build_left_rail()
	_build_bookmark_strip()
	_build_lens_dock()
	_build_travel_badge()
	set_active_nav("war_table")
	set_active_lens("terrain")

func _build_top_bar() -> void:
	var bar := PanelContainer.new()
	bar.anchor_right = 1.0
	bar.offset_bottom = 68
	bar.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(true))
	add_child(bar)

	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 14)
	bar.add_child(h)

	# House Garamov Crest + Cinzel Title
	var crest_box := HBoxContainer.new()
	crest_box.add_theme_constant_override("separation", 10)
	crest_box.mouse_filter = Control.MOUSE_FILTER_STOP
	crest_box.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	crest_box.gui_input.connect(func(event: InputEvent) -> void:
		if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
			nav_selected.emit("domain")
			crest_box.accept_event()
	)
	h.add_child(crest_box)

	var crest_ic := TextureRect.new()
	crest_ic.texture = UITokens.icon("garamov_crest")
	crest_ic.custom_minimum_size = Vector2(40, 44)
	crest_ic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	crest_ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	crest_box.add_child(crest_ic)

	var house_vb := VBoxContainer.new()
	house_vb.alignment = BoxContainer.ALIGNMENT_CENTER
	house_vb.add_theme_constant_override("separation", 0)
	crest_box.add_child(house_vb)

	var h_title := Label.new()
	h_title.text = "HOUSE GARAMOV"
	UITokens.style_display_label(h_title, 19, UITokens.BRASS_BRIGHT)
	house_vb.add_child(h_title)

	var h_sub := Label.new()
	h_sub.text = BRAND_LINE
	UITokens.style_ui_label(h_sub, 10, UITokens.IVORY_MUTED)
	house_vb.add_child(h_sub)

	var sp_l := Control.new()
	sp_l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h.add_child(sp_l)

	# 4 Crafted Resource Chips (JetBrains Mono tabular data)
	var chips_hb := HBoxContainer.new()
	chips_hb.add_theme_constant_override("separation", 8)
	h.add_child(chips_hb)

	chip_treasury = ResourceChip.new()
	chips_hb.add_child(chip_treasury)
	chip_treasury.configure("treasury", "TREASURY", "38,500 SM")

	chip_grain = ResourceChip.new()
	chips_hb.add_child(chip_grain)
	chip_grain.configure("supply", "WINTER GRAIN", "1,900 t")

	chip_banner = ResourceChip.new()
	chips_hb.add_child(chip_banner)
	chip_banner.configure("host", "BLACK BANNER", "200 / 1,000")

	chip_electors = ResourceChip.new()
	chips_hb.add_child(chip_electors)
	chip_electors.configure("realm", "ELECTORS", "1 / 7")
	_bind_resource_jump(chip_treasury, "domain", "Open domain and treasury")
	_bind_resource_jump(chip_grain, "keep", "Open Blackthorne Keep stores")
	_bind_resource_jump(chip_banner, "party", "Open party and Black Banner roster")
	_bind_resource_jump(chip_electors, "crowns", "Open the seven Elector offices")

	var sp_r := Control.new()
	sp_r.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h.add_child(sp_r)

	# Time / Speed Cluster + Date beneath (matching NB3 top-right cluster)
	var time_vb := VBoxContainer.new()
	time_vb.alignment = BoxContainer.ALIGNMENT_CENTER
	time_vb.add_theme_constant_override("separation", 2)
	h.add_child(time_vb)

	var speed_hb := HBoxContainer.new()
	speed_hb.alignment = BoxContainer.ALIGNMENT_CENTER
	speed_hb.add_theme_constant_override("separation", 4)
	time_vb.add_child(speed_hb)

	var speed_labels: Array[String] = ["II", "1x", "2x", "3x"]
	for i: int in range(4):
		var sb := Button.new()
		sb.text = speed_labels[i]
		sb.custom_minimum_size = Vector2(34, 26)
		sb.focus_mode = Control.FOCUS_ALL
		sb.tooltip_text = "Paused · Space" if i == 0 else "%dx campaign speed · %d" % [i, i]
		sb.add_theme_font_override("font", UITokens.font_mono())
		sb.add_theme_font_size_override("font_size", 12)
		var spd_idx: int = i
		sb.pressed.connect(func() -> void: CampaignState.set_speed(spd_idx))
		speed_hb.add_child(sb)
		speed_buttons.append(sb)

	lbl_date = Label.new()
	lbl_date.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	UITokens.style_mono_label(lbl_date, 11, UITokens.IVORY_MUTED)
	time_vb.add_child(lbl_date)

	# Soundtrack Mute / Next Compact Control
	var aud_vb := VBoxContainer.new()
	aud_vb.alignment = BoxContainer.ALIGNMENT_CENTER
	aud_vb.add_theme_constant_override("separation", 1)
	h.add_child(aud_vb)

	var aud_hb := HBoxContainer.new()
	aud_hb.add_theme_constant_override("separation", 4)
	aud_vb.add_child(aud_hb)

	btn_mute = Button.new()
	btn_mute.icon = UITokens.icon("audio")
	btn_mute.expand_icon = true
	btn_mute.custom_minimum_size = Vector2(36, 30)
	btn_mute.tooltip_text = "Toggle Soundtrack Mute"
	btn_mute.pressed.connect(func() -> void:
		var muted: bool = AudioManager.toggle_mute()
		btn_mute.modulate = Color(0.55, 0.50, 0.45) if muted else Color.WHITE
	)
	aud_hb.add_child(btn_mute)

	var btn_next := Button.new()
	btn_next.text = "NEXT"
	btn_next.custom_minimum_size = Vector2(46, 30)
	btn_next.add_theme_font_size_override("font_size", 10)
	btn_next.tooltip_text = "Next Track (40-Track Soundtrack)"
	btn_next.pressed.connect(func() -> void: AudioManager.play_next_track())
	aud_hb.add_child(btn_next)

	lbl_track = Label.new()
	lbl_track.text = "Dawn Watch"
	lbl_track.custom_minimum_size = Vector2(88, 0)
	lbl_track.clip_text = true
	lbl_track.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	lbl_track.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	UITokens.style_ui_label(lbl_track, 10, UITokens.BRASS)
	aud_vb.add_child(lbl_track)

func _build_left_rail() -> void:
	var rail_panel := PanelContainer.new()
	rail_panel.anchor_top = 0.0
	rail_panel.offset_left = 10
	rail_panel.offset_top = 82
	rail_panel.offset_right = 98
	rail_panel.offset_bottom = 648
	rail_panel.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	add_child(rail_panel)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 6)
	rail_panel.add_child(vb)

	var items: Array = [
		["war_table", "war_table", "War Table", "[1] Living 3D Continent"],
		["keep", "keep", "Keep [K]", "[K] Walk Blackthorne Great Hall"],
		["court", "court", "Court [C]", "[C] The Royal Court & Parley (128 Persons)"],
		["party", "host", "Party [P]", "[P] Party Roster, Troop Upgrades & Prisoners"],
		["domain", "realm", "Domain", "Garamov Domain, Academy & Deep Reach"],
		["host", "host", "Battle", "The Black Banner — 3D Tactical Drill"],
		["crowns", "diplomacy", "Crowns", "Foreign Crowns & 13-Polity Treaties"],
		["reckoning", "chronicle", "Reckoning", "Halvar Garamov · The Ice-and-Blood Reckoning"],
		["archive", "chronicle", "Archive", "[M] The Grand Archive"],
		["settings", "settings", "Settings", "Game, Vulkan & Accessibility"]
	]
	for entry: Variant in items:
		var arr: Array = entry as Array
		var tab_id: String = str(arr[0])
		if tab_id == "settings":
			var div := ColorRect.new()
			div.color = UITokens.BRASS_MUTED
			div.custom_minimum_size = Vector2(0, 1)
			vb.add_child(div)
		var btn := NavRailButton.new()
		vb.add_child(btn)
		btn.configure(str(arr[1]), str(arr[2]), str(arr[3]))
		btn.focus_mode = Control.FOCUS_ALL
		btn.pressed.connect(func() -> void: nav_selected.emit(tab_id))
		nav_buttons[tab_id] = btn

var _bookmark_strip: PanelContainer = null
var _tooltip_controls: Array[Control] = []

func _bind_non_sticky_tooltip(ctrl: Control, tip: String) -> void:
	ctrl.set_meta(&"stored_tip", tip)
	ctrl.tooltip_text = ""
	if not _tooltip_controls.has(ctrl):
		_tooltip_controls.append(ctrl)
	if not ctrl.mouse_entered.is_connected(_on_ctrl_tip_enter):
		ctrl.mouse_entered.connect(_on_ctrl_tip_enter.bind(ctrl))
	if not ctrl.mouse_exited.is_connected(_on_ctrl_tip_exit):
		ctrl.mouse_exited.connect(_on_ctrl_tip_exit.bind(ctrl))
	if ctrl is BaseButton:
		var bb: BaseButton = ctrl as BaseButton
		if not bb.pressed.is_connected(_on_ctrl_tip_exit):
			bb.pressed.connect(_on_ctrl_tip_exit.bind(ctrl))

func _on_ctrl_tip_enter(ctrl: Control) -> void:
	if is_instance_valid(ctrl) and ctrl.has_meta(&"stored_tip"):
		ctrl.tooltip_text = str(ctrl.get_meta(&"stored_tip"))

func _on_ctrl_tip_exit(ctrl: Control) -> void:
	if is_instance_valid(ctrl):
		ctrl.tooltip_text = ""
		ctrl.release_focus()

func _build_bookmark_strip() -> void:
	# 42px Ergonomic Bottom-Left Sovereign Quick-Jump Bar (14px legible font + exact Vault settlement IDs!)
	var strip := PanelContainer.new()
	_bookmark_strip = strip
	strip.anchor_left = 0.0
	strip.anchor_top = 1.0
	strip.anchor_right = 0.0
	strip.anchor_bottom = 1.0
	strip.offset_left = 108
	strip.offset_top = -64
	strip.offset_right = 684
	strip.offset_bottom = -14
	strip.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	add_child(strip)

	var hb := HBoxContainer.new()
	hb.add_theme_constant_override("separation", 6)
	strip.add_child(hb)

	var bookmark_index: int = 0
	for bm: Array in [["Blackthorne", "blackthorne_keep", "Home"], ["Frostgate", "frostgate", "North Pass"], ["Greybridge", "greybridge", "River Arch"], ["Valedorn", "valedorn_city", "High Throne"], ["Aurevannis", "aurevannis", "Ashen Capital"]]:
		var b := Button.new()
		b.text = str(bm[0])
		b.focus_mode = Control.FOCUS_ALL
		var key_hint: String = "F%d" % (bookmark_index + 1) if bookmark_index < 4 else ""
		_bind_non_sticky_tooltip(b, "Center camera on %s (%s)%s" % [str(bm[0]), str(bm[2]), " · " + key_hint if not key_hint.is_empty() else ""])
		b.custom_minimum_size = Vector2(106, 36)
		b.add_theme_font_size_override("font_size", 14)
		b.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS, 1))
		b.add_theme_stylebox_override("hover", UITokens.make_button_style(Color(0.22, 0.175, 0.135, 0.98), UITokens.BRASS_BRIGHT, 1))
		b.add_theme_color_override("font_color", Color("#F0E4CC"))
		b.add_theme_color_override("font_hover_color", Color("#FFF9EC"))
		var sid: String = str(bm[1])
		b.pressed.connect(func() -> void:
			clear_all_rail_tooltips()
			bookmark_requested.emit(sid)
		)
		hb.add_child(b)
		bookmark_index += 1

func get_quick_jump_rect() -> Rect2:
	return _bookmark_strip.get_global_rect() if _bookmark_strip != null else Rect2()

func clear_all_rail_tooltips() -> void:
	for k: Variant in nav_buttons.keys():
		var nb: NavRailButton = nav_buttons[k] as NavRailButton
		if is_instance_valid(nb):
			nb._clear_stuck_tooltip()
	for ctrl: Control in _tooltip_controls:
		if is_instance_valid(ctrl):
			ctrl.tooltip_text = ""
			ctrl.release_focus()
	var vp: Viewport = get_viewport()
	if vp != null:
		vp.gui_release_focus()

func _build_lens_dock() -> void:
	var dock := PanelContainer.new()
	dock.anchor_left = 1.0
	dock.anchor_top = 1.0
	dock.anchor_right = 1.0
	dock.anchor_bottom = 1.0
	dock.offset_left = -594
	dock.offset_top = -64
	dock.offset_right = -16
	dock.offset_bottom = -14
	dock.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	add_child(dock)

	var hb := HBoxContainer.new()
	hb.add_theme_constant_override("separation", 6)
	dock.add_child(hb)

	for lens: Array in [
		["Terrain", "terrain", "lens_terrain", "Physical alpine relief, forests & rivers"],
		["Political", "political", "lens_political", "13-Polity territorial borders & realm colors"],
		["Parchment", "parchment", "lens_parchment", "Illuminated historical cartographic atlas"],
		["Winter", "winter", "lens_winter", "Blackfrost snowline & winter attrition overlay"]
	]:
		var b := Button.new()
		b.text = str(lens[0])
		b.icon = UITokens.icon(str(lens[2]))
		b.expand_icon = false
		b.focus_mode = Control.FOCUS_ALL
		var lens_index: int = _lens_ids.find(str(lens[1]))
		var lens_hint: String = "%s · F%d" % [str(lens[3]), lens_index + 6] if lens_index < 3 else str(lens[3])
		_bind_non_sticky_tooltip(b, lens_hint)
		b.custom_minimum_size = Vector2(112, 36)
		b.add_theme_font_size_override("font_size", 14)
		b.add_theme_color_override("font_color", Color("#F0E4CC"))
		b.add_theme_color_override("font_hover_color", Color("#FFF9EC"))
		var lid: String = str(lens[1])
		b.pressed.connect(func() -> void:
			clear_all_rail_tooltips()
			set_active_lens(lid)
			lens_selected.emit(lid)
		)
		hb.add_child(b)
		lens_buttons[lid] = b

	var sep := ColorRect.new()
	sep.color = UITokens.BRASS_MUTED
	sep.custom_minimum_size = Vector2(1, 24)
	sep.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	hb.add_child(sep)

	var b_home := Button.new()
	b_home.icon = UITokens.icon("atlas")
	b_home.expand_icon = true
	b_home.focus_mode = Control.FOCUS_ALL
	b_home.custom_minimum_size = Vector2(38, 32)
	_bind_non_sticky_tooltip(b_home, "Center on Blackthorne Keep [Home]")
	b_home.pressed.connect(func() -> void:
		clear_all_rail_tooltips()
		focus_home_requested.emit()
	)
	hb.add_child(b_home)

	var b_save := Button.new()
	b_save.icon = UITokens.icon("save")
	b_save.expand_icon = true
	b_save.focus_mode = Control.FOCUS_ALL
	b_save.custom_minimum_size = Vector2(38, 32)
	_bind_non_sticky_tooltip(b_save, "Seal & Save Chronicle [F5]")
	b_save.pressed.connect(func() -> void:
		clear_all_rail_tooltips()
		save_requested.emit()
	)
	hb.add_child(b_save)

func set_active_nav(tab_id: String) -> void:
	for k: String in nav_buttons.keys():
		var nb: NavRailButton = nav_buttons[k] as NavRailButton
		nb.set_active(k == tab_id)

func set_active_lens(lens_id: String) -> void:
	active_lens = lens_id
	for k: String in lens_buttons.keys():
		var b: Button = lens_buttons[k] as Button
		if k == lens_id:
			b.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
		else:
			b.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS_MUTED, 1))

func _bind_resource_jump(chip: ResourceChip, tab_id: String, hint: String) -> void:
	chip.mouse_filter = Control.MOUSE_FILTER_STOP
	chip.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	chip.tooltip_text = hint
	chip.gui_input.connect(func(event: InputEvent) -> void:
		if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
			nav_selected.emit(tab_id)
			chip.accept_event()
	)

func refresh_state() -> void:
	if chip_treasury == null:
		return
	chip_treasury.set_value("%s SM" % UITokens.format_int(CampaignState.treasury_sm))
	chip_treasury.tooltip_text = "Sovereign Treasury (Silver Marks)\nDaily Tax & Trade Yield: +185 SM/day\nUsed for grain convoys, Deep Reach surveys, levies & envoys."
	var grain_col: Color = UITokens.ALERT_CORAL if CampaignState.winter_grain_t < 600 else UITokens.IVORY
	var daily_drain: int = 18 if CampaignState.is_winter else 11
	var days_left: int = int(CampaignState.winter_grain_t / max(1, daily_drain))
	chip_grain.set_value("%s t" % UITokens.format_int(CampaignState.winter_grain_t), grain_col)
	chip_grain.tooltip_text = "Blackthorne Winter Grain Vaults\nCurrent Consumption: -%d t/day (%s)\nEstimated Reserves: %d days before winter rationing." % [daily_drain, CampaignState.season, days_left]
	chip_banner.set_value("%d / %s" % [CampaignState.black_banner_active, UITokens.format_int(CampaignState.black_banner_sworn)])
	chip_banner.tooltip_text = "The Black Banner\n%d active central cadre · %d sworn Domain total · %d Frontier Wardens across 31 watch stations." % [CampaignState.black_banner_active, CampaignState.black_banner_sworn, CampaignState.domain_wardens]
	chip_electors.set_value("%d / %d" % [CampaignState.electors_pledged, CampaignState.electors_total], UITokens.BRASS_BRIGHT)
	chip_electors.tooltip_text = "High Throne of Valedorn Succession\n%d of %d formal Electoral recognitions · four are required by law." % [CampaignState.electors_pledged, CampaignState.electors_total]
	var calendar_date: Dictionary = CampaignState.get_campaign_calendar_date()
	lbl_date.text = "D%d · %s %d · %s %d · %s · %02d:00" % [CampaignState.campaign_day, str(calendar_date.get("era", "CR")), int(calendar_date.get("year", 1)), str(calendar_date.get("month", "Redleaf")), int(calendar_date.get("day", 1)), CampaignState.season, CampaignState.hour_of_day]
	lbl_date.tooltip_text = "Campaign Reckoning: relative 365-day years, four 91-day seasons, twelve named months and one intercalary Crownrest day. No absolute historical year is assigned; the existing DynastyManager aging and weather state remain authoritative."

	for i: int in range(speed_buttons.size()):
		var sb: Button = speed_buttons[i]
		if i == CampaignState.speed:
			sb.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
		else:
			sb.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS_MUTED, 1))

func _build_travel_badge() -> void:
	_travel_badge = PanelContainer.new()
	_travel_badge.anchor_left = 1.0
	_travel_badge.anchor_right = 1.0
	_travel_badge.offset_left = -396
	_travel_badge.offset_top = 76
	_travel_badge.offset_right = -16
	_travel_badge.offset_bottom = 110
	_travel_badge.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_travel_badge.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	add_child(_travel_badge)

	lbl_travel_status = Label.new()
	lbl_travel_status.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl_travel_status.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	lbl_travel_status.text = "PAUSED · Camped at Blackthorne Keep · 0.0 km/h"
	UITokens.style_mono_label(lbl_travel_status, 12, Color("#F5EBD6"))
	_travel_badge.add_child(lbl_travel_status)

func update_travel_status(speed_kmh: float, target_name: String, paused: bool, terrain_tag: String) -> void:
	if lbl_travel_status == null:
		return
	var state_str: String = "PAUSED" if paused else "MARCHING"
	var route_str: String = target_name if not target_name.is_empty() else "Holding Position"
	var tag_str: String = " (%s)" % terrain_tag if not terrain_tag.is_empty() else ""
	lbl_travel_status.text = "%s · %s%s · %.1f km/h" % [state_str, route_str, tag_str, speed_kmh]
	var col: Color = UITokens.BRASS_BRIGHT if not paused else Color("#F5EBD6")
	lbl_travel_status.add_theme_color_override("font_color", col)

func set_track_title(title_text: String) -> void:
	if lbl_track != null:
		lbl_track.text = title_text.substr(0, 22)
