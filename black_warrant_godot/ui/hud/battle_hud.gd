class_name BattleHUD
extends Control
## BattleHUD — Distinct Command Identity for Real-Time 3D Tactical Battles:
## Metallic Balance-of-Power Bar, Live Tactical Minimap & Compass, 42px SVG Command Bar,
## Clean 14px Source Sans Field Dispatch, and Slow-Mo Vignette Feedback.

signal order_issued(order_id: String)
signal exit_requested()

var _lbl_title: Label
var _lbl_friendly: Label
var _lbl_enemy: Label
var _bar_friendly: ProgressBar
var _bar_enemy: ProgressBar
var _lbl_order_badge: Label
var _lbl_vanguard_info: Label
var _lbl_events: RichTextLabel
var _dispatch_panel: PanelContainer = null
var _squad_drawer: PanelContainer = null
var _minimap_canvas: Control
var _minimap_units: Array[Dictionary] = []
var _slowmo_vignette: ColorRect
var _order_buttons: Dictionary = {}
var _event_lines: Array[String] = []

func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	visible = false
	_build_slowmo_overlay()
	_build_top_force_bar()
	_build_left_vanguard_and_minimap()
	_build_bottom_orders()
	_build_right_event_feed()
	set_active_order("shieldwall")
	Events.unit_killed.connect(_on_unit_killed)

func _build_slowmo_overlay() -> void:
	_slowmo_vignette = ColorRect.new()
	_slowmo_vignette.set_anchors_preset(Control.PRESET_FULL_RECT)
	_slowmo_vignette.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_slowmo_vignette.color = Color(0.08, 0.14, 0.22, 0.18)
	_slowmo_vignette.visible = false
	add_child(_slowmo_vignette)

func set_slow_mo_visual(active_slow: bool) -> void:
	if _slowmo_vignette != null:
		_slowmo_vignette.visible = active_slow

func _build_top_force_bar() -> void:
	var panel := PanelContainer.new()
	panel.anchor_left = 0.5
	panel.anchor_right = 0.5
	panel.offset_left = -450
	panel.offset_right = 450
	panel.offset_top = 14
	panel.offset_bottom = 86
	panel.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	add_child(panel)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 6)
	panel.add_child(vb)

	_lbl_title = Label.new()
	_lbl_title.text = "GREYBRIDGE CROSSING — HOLD THE STONE ARCH"
	_lbl_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	UITokens.style_display_label(_lbl_title, 15, UITokens.BRASS_BRIGHT)
	vb.add_child(_lbl_title)

	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 10)
	vb.add_child(row)

	_lbl_friendly = Label.new()
	UITokens.style_mono_label(_lbl_friendly, 14, UITokens.IVORY)
	row.add_child(_lbl_friendly)

	var cap_l := ColorRect.new()
	cap_l.color = UITokens.BRASS_BRIGHT
	cap_l.custom_minimum_size = Vector2(3, 14)
	row.add_child(cap_l)

	_bar_friendly = _make_force_bar(UITokens.BRASS)
	row.add_child(_bar_friendly)

	var clash_pip := ColorRect.new()
	clash_pip.color = UITokens.IVORY
	clash_pip.custom_minimum_size = Vector2(3, 16)
	row.add_child(clash_pip)

	_bar_enemy = _make_force_bar(UITokens.WAX_CRIMSON_HOV)
	row.add_child(_bar_enemy)

	var cap_r := ColorRect.new()
	cap_r.color = UITokens.BRASS_BRIGHT
	cap_r.custom_minimum_size = Vector2(3, 14)
	row.add_child(cap_r)

	_lbl_enemy = Label.new()
	UITokens.style_mono_label(_lbl_enemy, 14, Color(0.95, 0.65, 0.60))
	row.add_child(_lbl_enemy)

func _make_force_bar(fill_col: Color) -> ProgressBar:
	var pb := ProgressBar.new()
	pb.show_percentage = false
	pb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	pb.custom_minimum_size = Vector2(130, 14)
	pb.max_value = 100.0
	pb.value = 100.0
	var bg := StyleBoxFlat.new()
	bg.bg_color = UITokens.BLACK_IRON
	bg.border_color = UITokens.BRASS_MUTED
	bg.set_border_width_all(1)
	var fg := StyleBoxFlat.new()
	fg.bg_color = fill_col
	pb.add_theme_stylebox_override("background", bg)
	pb.add_theme_stylebox_override("fill", fg)
	return pb

func _build_left_vanguard_and_minimap() -> void:
	var panel := PanelContainer.new()
	panel.offset_left = 18
	panel.offset_top = 98
	panel.offset_right = 270
	panel.offset_bottom = 336
	panel.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	add_child(panel)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 6)
	panel.add_child(vb)

	var hdr := Label.new()
	hdr.text = "THE BLACK BANNER · TACTICAL MAP"
	UITokens.style_display_label(hdr, 12, UITokens.BRASS_BRIGHT)
	vb.add_child(hdr)

	_lbl_vanguard_info = Label.new()
	_lbl_vanguard_info.text = "Eldar Garamov · Vanguard & Arbalests"
	UITokens.style_ui_label(_lbl_vanguard_info, 13, UITokens.IVORY_MUTED)
	vb.add_child(_lbl_vanguard_info)

	_lbl_order_badge = Label.new()
	UITokens.style_mono_label(_lbl_order_badge, 13, UITokens.BRASS_BRIGHT)
	vb.add_child(_lbl_order_badge)

	# Live Orthogonal Tactical Minimap locked to fixed aspect bounds (never collapses!)
	var map_frame := PanelContainer.new()
	map_frame.custom_minimum_size = Vector2(228, 128)
	map_frame.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	map_frame.size_flags_vertical = Control.SIZE_EXPAND_FILL
	map_frame.add_theme_stylebox_override("panel", UITokens.make_button_style(Color(0.06, 0.08, 0.09, 0.96), UITokens.BRASS_MUTED, 1))
	vb.add_child(map_frame)

	_minimap_canvas = Control.new()
	_minimap_canvas.custom_minimum_size = Vector2(220, 120)
	_minimap_canvas.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_minimap_canvas.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_minimap_canvas.draw.connect(_draw_tactical_minimap)
	map_frame.add_child(_minimap_canvas)

var _active_biome: String = "greybridge_arch"

func set_biome(biome_id: String) -> void:
	_active_biome = biome_id
	if _minimap_canvas != null:
		_minimap_canvas.queue_redraw()

func _draw_tactical_minimap() -> void:
	if _minimap_canvas == null:
		return
	var sz: Vector2 = _minimap_canvas.size
	if sz.x < 40.0 or sz.y < 40.0:
		return
	var mid_y: float = sz.y * 0.5
	if _active_biome == "alpine_forest_road":
		# Open dirt forest road corridor flanked by conifer canopy markers
		_minimap_canvas.draw_rect(Rect2(0.0, 0.0, sz.x, sz.y), Color(0.07, 0.11, 0.08, 0.96))
		_minimap_canvas.draw_rect(Rect2(sz.x * 0.5 - 16.0, 0.0, 32.0, sz.y), Color(0.29, 0.23, 0.17, 0.90))
		for tree_p: Vector2 in [
			Vector2(0.14, 0.22), Vector2(0.22, 0.44), Vector2(0.16, 0.72), Vector2(0.30, 0.30), Vector2(0.28, 0.80),
			Vector2(0.72, 0.26), Vector2(0.84, 0.48), Vector2(0.76, 0.74), Vector2(0.68, 0.60), Vector2(0.86, 0.20)
		]:
			_minimap_canvas.draw_circle(Vector2(tree_p.x * sz.x, tree_p.y * sz.y), 6.0, Color(0.14, 0.24, 0.14, 0.88))
	elif _active_biome == "eastern_steppe_plain":
		# Open grassland plain with low ridgeline contours (zero river/bridge!)
		_minimap_canvas.draw_rect(Rect2(0.0, 0.0, sz.x, sz.y), Color(0.16, 0.14, 0.09, 0.96))
		_minimap_canvas.draw_polyline(PackedVector2Array([Vector2(0.0, sz.y * 0.18), Vector2(sz.x * 0.35, sz.y * 0.10), Vector2(sz.x * 0.70, sz.y * 0.22), Vector2(sz.x, sz.y * 0.14)]), Color(0.30, 0.26, 0.18, 0.65), 2.0, true)
		_minimap_canvas.draw_polyline(PackedVector2Array([Vector2(0.0, sz.y * 0.84), Vector2(sz.x * 0.42, sz.y * 0.90), Vector2(sz.x * 0.78, sz.y * 0.80), Vector2(sz.x, sz.y * 0.86)]), Color(0.30, 0.26, 0.18, 0.65), 2.0, true)
	else:
		# Draw actual S-curved alpine river matching Battle3D._river_center_z(wx)
		var r_pts: PackedVector2Array = PackedVector2Array()
		for i: int in range(25):
			var u: float = float(i) / 24.0
			var wx: float = lerpf(-28.0, 28.0, u)
			var bend: float = (sin(wx * 0.042) * 3.6 + sin(wx * 0.088) * 1.25) * smoothstep(5.0, 16.0, absf(wx))
			var py_r: float = clampf((bend / 44.0 + 0.5) * sz.y, 16.0, sz.y - 16.0)
			r_pts.append(Vector2(u * sz.x, py_r))
		_minimap_canvas.draw_polyline(r_pts, Color(0.11, 0.26, 0.34, 0.92), 20.0, true)
		# Greybridge Stone Arch center
		_minimap_canvas.draw_rect(Rect2(sz.x * 0.5 - 9.0, mid_y - 17.0, 18.0, 34.0), Color(0.58, 0.51, 0.40, 0.96))
	# Compass N indicator
	_minimap_canvas.draw_string(UITokens.font_display(), Vector2(sz.x * 0.5 - 4.0, 13.0), "N", HORIZONTAL_ALIGNMENT_CENTER, -1, 11, UITokens.BRASS_BRIGHT)
	# Live unit positions mapped from fixed world [-28..28] x [-22..22]
	for u: Dictionary in _minimap_units:
		var wp: Vector3 = u.get("pos", Vector3.ZERO) as Vector3
		var px: float = clampf((wp.x / 56.0 + 0.5) * sz.x, 6.0, sz.x - 6.0)
		var py: float = clampf((wp.z / 44.0 + 0.5) * sz.y, 6.0, sz.y - 6.0)
		var col: Color = UITokens.BRASS_BRIGHT if bool(u.get("eldar", false)) else (Color(0.84, 0.72, 0.42) if bool(u.get("friendly", false)) else Color(0.82, 0.24, 0.22))
		var rad: float = 4.2 if bool(u.get("eldar", false)) else 2.8
		_minimap_canvas.draw_circle(Vector2(px, py), rad, col)

func _build_right_event_feed() -> void:
	var panel := PanelContainer.new()
	_dispatch_panel = panel
	panel.anchor_left = 1.0
	panel.anchor_right = 1.0
	panel.offset_left = -312
	panel.offset_right = -18
	panel.offset_top = 98
	panel.offset_bottom = 204
	panel.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	add_child(panel)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 5)
	panel.add_child(vb)

	var hdr := Label.new()
	hdr.text = "FIELD DISPATCH"
	UITokens.style_display_label(hdr, 13, UITokens.BRASS_BRIGHT)
	vb.add_child(hdr)

	# Color-coded live Kill Feed & Field Dispatch (cleared cleanly on every new battle launch!)
	_lbl_events = RichTextLabel.new()
	_lbl_events.bbcode_enabled = true
	_lbl_events.fit_content = true
	_lbl_events.scroll_active = false
	_lbl_events.custom_minimum_size = Vector2(260, 62)
	_lbl_events.add_theme_font_override("normal_font", UITokens.font_ui())
	_lbl_events.add_theme_font_size_override("normal_font_size", 13)
	_lbl_events.add_theme_color_override("default_color", UITokens.IVORY)
	_lbl_events.text = ""
	vb.add_child(_lbl_events)
	# Auto-hide empty FIELD DISPATCH panel until real combat events occur!
	_dispatch_panel.visible = false

func _build_bottom_orders() -> void:
	# Single-Row Ergonomic High-Contrast Command Bar + Collapsible Squads/Formations Drawer (replaces 21-button clutter!)
	var bar := PanelContainer.new()
	bar.anchor_left = 0.5
	bar.anchor_top = 1.0
	bar.anchor_right = 0.5
	bar.anchor_bottom = 1.0
	bar.offset_left = -620
	bar.offset_right = 620
	bar.offset_top = -70
	bar.offset_bottom = -14
	bar.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	add_child(bar)

	# Collapsible Squad & Formation Drawer (hidden by default; hotkeys 0-4 & F1-F6 always active!)
	_squad_drawer = PanelContainer.new()
	_squad_drawer.anchor_left = 0.5
	_squad_drawer.anchor_top = 1.0
	_squad_drawer.anchor_right = 0.5
	_squad_drawer.anchor_bottom = 1.0
	_squad_drawer.offset_left = -460
	_squad_drawer.offset_right = 460
	_squad_drawer.offset_top = -112
	_squad_drawer.offset_bottom = -74
	_squad_drawer.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	_squad_drawer.visible = false
	add_child(_squad_drawer)
	var ghb := HBoxContainer.new()
	ghb.alignment = BoxContainer.ALIGNMENT_CENTER
	ghb.add_theme_constant_override("separation", 5)
	_squad_drawer.add_child(ghb)
	for g_spec: Array in [["[0] All", "group_0"], ["[1] Inf", "group_1"], ["[2] Xbow", "group_2"], ["[3] Cav", "group_3"], ["[4] Guard", "group_4"], ["Flag", "move_flag"], ["Follow", "follow"], ["Line", "fmt_line"], ["Loose", "fmt_loose"], ["Circle", "fmt_circle"], ["Wedge", "fmt_wedge"]]:
		var gb := Button.new()
		gb.text = str(g_spec[0])
		gb.custom_minimum_size = Vector2(72, 28)
		gb.add_theme_font_size_override("font_size", 11)
		gb.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS_MUTED, 1))
		gb.add_theme_color_override("font_color", Color("#F4E9D2"))
		gb.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
		var goid: String = str(g_spec[1])
		gb.pressed.connect(func() -> void: order_issued.emit(goid))
		ghb.add_child(gb)

	var hb := HBoxContainer.new()
	hb.alignment = BoxContainer.ALIGNMENT_CENTER
	hb.add_theme_constant_override("separation", 6)
	bar.add_child(hb)

	var b_sq := Button.new()
	b_sq.text = "Squads"
	b_sq.custom_minimum_size = Vector2(78, 40)
	b_sq.add_theme_font_size_override("font_size", 13)
	b_sq.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS_MUTED, 1))
	b_sq.add_theme_color_override("font_color", Color("#F4E9D2"))
	b_sq.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
	b_sq.pressed.connect(func() -> void:
		if _squad_drawer != null:
			_squad_drawer.visible = not _squad_drawer.visible
	)
	hb.add_child(b_sq)

	for ord: Array in [
		["F1 Hold", "hold", "tac_hold"],
		["F2 Shieldwall", "shieldwall", "tac_shieldwall"],
		["F3 Charge", "charge", "tac_charge"],
		["F4 Volley", "volley", "tac_volley"]
	]:
		var b := Button.new()
		b.text = str(ord[0])
		b.icon = UITokens.icon(str(ord[2]))
		b.custom_minimum_size = Vector2(118, 40)
		b.add_theme_font_size_override("font_size", 13)
		b.add_theme_color_override("font_color", Color("#F4E9D2"))
		b.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
		var oid: String = str(ord[1])
		b.pressed.connect(func() -> void:
			set_active_order(oid)
			order_issued.emit(oid)
		)
		hb.add_child(b)
		_order_buttons[oid] = b

	for spec: Array in [
		["[Q] Rally", "rally", "tac_rally"],
		["[T] Brace", "brace", "tac_brace"],
		["[G] Fire", "fire_volley", "tac_fire"],
		["[H] Horse", "summon_mount", "tac_lead"],
		["[Tab] Cam", "hero_mode", "tac_lead"]
	]:
		var ab := Button.new()
		ab.text = str(spec[0])
		ab.icon = UITokens.icon(str(spec[2]))
		ab.custom_minimum_size = Vector2(104, 40)
		UITokens.apply_gold_cta_style(ab)
		ab.add_theme_font_override("font", UITokens.font_display())
		ab.add_theme_font_size_override("font_size", 12)
		var aid: String = str(spec[1])
		ab.pressed.connect(func() -> void: order_issued.emit(aid))
		hb.add_child(ab)

	var b_slow := Button.new()
	b_slow.text = "Slow"
	b_slow.icon = UITokens.icon("tac_slowmo")
	b_slow.custom_minimum_size = Vector2(82, 40)
	b_slow.add_theme_font_size_override("font_size", 13)
	b_slow.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS_MUTED, 1))
	b_slow.add_theme_color_override("font_color", Color("#F4E9D2"))
	b_slow.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
	b_slow.pressed.connect(func() -> void: order_issued.emit("slow_mo"))
	hb.add_child(b_slow)

	var b_ret := Button.new()
	b_ret.text = "Return"
	b_ret.custom_minimum_size = Vector2(78, 40)
	b_ret.add_theme_font_size_override("font_size", 13)
	b_ret.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS_MUTED, 1))
	b_ret.add_theme_color_override("font_color", Color("#F4E9D2"))
	b_ret.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
	b_ret.pressed.connect(func() -> void: exit_requested.emit())
	hb.add_child(b_ret)

func set_biome_title(title_text: String) -> void:
	if _lbl_title != null:
		_lbl_title.text = title_text
	var up: String = title_text.to_upper()
	if up.contains("STEPPE"):
		set_biome("eastern_steppe_plain")
	elif up.contains("FOREST"):
		set_biome("alpine_forest_road")
	else:
		set_biome("greybridge_arch")

func set_active_order(oid: String) -> void:
	if _lbl_order_badge != null:
		_lbl_order_badge.text = "ACTIVE ORDER: %s" % oid.to_upper()
	for k: String in _order_buttons.keys():
		var b: Button = _order_buttons[k] as Button
		if k == oid:
			b.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
		else:
			b.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS_MUTED, 1))

func update_forces(f_alive: int, f_hp: float, f_max: float, e_alive: int, e_hp: float, e_max: float, enemy_name: String, unit_dots: Array[Dictionary] = []) -> void:
	if _lbl_friendly == null:
		return
	_lbl_friendly.text = "BANNER %d" % f_alive
	var clean_enemy: String = enemy_name.to_upper()
	if clean_enemy.length() > 16:
		clean_enemy = "HOSTILE VANGUARD"
	_lbl_enemy.text = "%s %d" % [clean_enemy, e_alive]
	_bar_friendly.value = clampf((f_hp / maxf(1.0, f_max)) * 100.0, 0.0, 100.0)
	_bar_enemy.value = clampf((e_hp / maxf(1.0, e_max)) * 100.0, 0.0, 100.0)
	_minimap_units = unit_dots
	if _minimap_canvas != null:
		_minimap_canvas.queue_redraw()

func reset_hud_state() -> void:
	## Clears all leftover dispatch kill-feed entries and resets active order to SHIELDWALL between battles!
	_event_lines.clear()
	if _lbl_events != null:
		_lbl_events.text = ""
	if _dispatch_panel != null:
		_dispatch_panel.visible = false
	if _squad_drawer != null:
		_squad_drawer.visible = false
	set_active_order("shieldwall")

func get_dispatch_event_count() -> int:
	return _event_lines.size()

func get_field_dispatch_rect() -> Rect2:
	return _dispatch_panel.get_global_rect() if _dispatch_panel != null else Rect2()

func _on_unit_killed(uname: String, friendly: bool, _pos: Vector3) -> void:
	if not visible:
		return
	var clean_name: String = uname.strip_edges()
	while clean_name.begins_with("Hostile Hostile "):
		clean_name = clean_name.substr(8)
	var col_hex: String = "#E67268" if friendly else "#E2C178"
	var msg: String = "[color=%s]%s[/color]" % [col_hex, clean_name] if clean_name.contains("->") else (
		"[color=%s]%s fell.[/color]" % [col_hex, clean_name] if friendly else "[color=%s]%s defeated.[/color]" % [col_hex, clean_name]
	)
	_event_lines.push_front(msg)
	if _event_lines.size() > 4:
		_event_lines.resize(4)
	if _lbl_events != null:
		_lbl_events.text = "\n".join(_event_lines)
	if _dispatch_panel != null:
		_dispatch_panel.visible = not _event_lines.is_empty()
